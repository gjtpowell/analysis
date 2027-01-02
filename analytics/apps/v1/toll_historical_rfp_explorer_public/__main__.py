"""Historical RFP Explorer for the TollsHistory repository. Runs directly as a ZIP."""
from contextlib import closing
from pathlib import Path
from urllib.parse import urlsplit,parse_qsl,unquote
from decimal import Decimal
from collections import Counter
import argparse,base64,csv,io,json,os,re,sys,tempfile,webbrowser,zipfile

ROOT=Path.cwd()
APP=Path(sys.argv[0]).resolve()
def asset(filename):
    if APP.is_file() and zipfile.is_zipfile(APP):
        with zipfile.ZipFile(APP) as z:return z.read('src/'+filename)
    return (Path(__file__).resolve().parent/'src'/filename).read_bytes()
def read(filename):return asset(filename).decode('utf-8')
def clean(v):return ' '.join(str(v or '').split())
def urlclean(value,public=False):
    u=(value or '').strip()
    try:
        if not u or len(u)>2500 or re.search(r'[\x00-\x1f\\]',u):return ''
        p=urlsplit(u)
        host=(p.hostname or '').lower().rstrip('.')
        if p.scheme not in ('https','http') or (public and p.scheme!='https'):return ''
        if p.username is not None or p.password is not None or p.port not in (None,443,80):return ''
        if '.' not in host or host.endswith(('.internal','.local','.lan','.localhost','.invalid','.test')):return ''
        if not re.fullmatch(r'[a-z0-9.-]+[.][a-z]{2,}',host):return ''
        if any(re.search(r'(?i)token|signature|passw|credential|secret|session|auth|accesskey|api.key|^key$|^sig$|^x-amz|^x-goog|^sastoken',k) for k,v in parse_qsl(p.query,keep_blank_values=True)):return ''
        if public and (p.query or p.fragment):return ''
        if re.search(r'(?i)(?:login|sign-in|logout|reset-password|access_token|jsessionid)',unquote(u)):return ''
        return u
    except ValueError:return ''

def get_rows(conn,sql,ids=None):
    return list(conn.execute(read(sql), (ids,))) if ids is not None else list(conn.execute(read(sql)))
def get_year(value):
    y=clean(value)
    return int(y) if re.fullmatch(r'(?:19|20)\d\d',y) else None
def record(identifier,agency,state,title,year,ref,status,why=''):
    return dict(id=identifier,agency=clean(agency) or 'Agency not recorded',state=clean(state).upper() or 'UNKNOWN',
        title=clean(title) or 'Untitled solicitation',year=get_year(year),ref=clean(ref),status=status,
        reason=clean(why)[:650],documents=[],evidence=[])
def document(sha,url,status='',title=''):
    return dict(key=sha,url=url,status=clean(status),title=clean(title)[:260])
def add_excerpt(job,sha,loc,excerpt,kind):
    if not clean(excerpt) or len(job['evidence'])>=4:return
    idx=next((i for i,d in enumerate(job['documents']) if sha and d['key']==sha),None)
    if idx is None or any(e['text']==clean(excerpt) for e in job['evidence']):return
    job['evidence'].append(dict(text=clean(excerpt),where=clean(loc),doc=idx,kind=kind))

RULES=[
 ('Roadside systems',r'roadside|\brtcs\b|gantr(?:y|ies)|lane system|toll plaza|vehicle detection|transponder|open road|toll collection system|all.electronic|cashless|tolling system|\baet\b'),
 ('Back office',r'back.office|customer service|\bcsc\b|\bvpc\b|account management|invoice|mailing|violation|payment processing|banking|debt collection|collection agency'),
 ('Bridge & roadway',r'bridge|interchange|pavement|highway|tunnel|roadway|civil|inspection|express lane|resurfac|construction'),
 ('Operations',r'operations?|maintenance|facilit(?:y|ies)|service plaza|managed services|armored|courier'),
 ('Advisory & design',r'consult|advis|engineering|professional services|traffic|design|legal|financ|planning'),
 ('Toll services',r'toll|e.zpass|\betc\b|riverlink|peach pass')]
def finish(jobs,public=False):
    for ix,j in enumerate(jobs,1):
        docs=j['documents']
        for d in docs:d.pop('key',None)
        t=j['title']
        j['topics']=[name for name,pattern in RULES if re.search(pattern,t,re.I)] or ['Other scope']
        if public:
            j['id']='listing-'+str(ix)
            j['reason']='';j['evidence']=[]
            for d in docs:d['status']='';d['title']=''
    return jobs
def preview():
    jobs=[]
    for i,k in enumerate(json.loads(read('archive.json')).values()):
        j=record('archive-'+str(i+1),k['agency'],k['state'],k['title'],k['year'],k['ref'],'archive')
        j['documents'].append(document('original',urlclean(k['url'])))
        if k.get('excerpt'):add_excerpt(j,'original','PDF page '+str(k['page']),k['excerpt'],'Archive excerpt')
        jobs.append(j)
    return dict(mode='preview',asof='',jobs=finish(jobs))

def attach_awards(path,found):
    # No inference by name, similarity, dollar amount or shared source region.
    used=set()
    with path.open(encoding='utf-8-sig',newline='') as fh:
        rows=csv.DictReader(fh)
        if rows.fieldnames!=['job','amount_usd','source_url','locator','verified']:
            raise ValueError('Unexpected verified award header. See verified-awards-template.csv.')
        for n,row in enumerate(rows,2):
            if clean(row['verified']).lower()!='yes':continue
            job=clean(row['job']);url=urlclean(row['source_url']);value=clean(row['amount_usd']);loc=clean(row['locator'])
            if job not in found or job in used or not url or not loc or not re.fullmatch(r'[0-9]{1,12}(?:[.][0-9]{1,2})?',value) or Decimal(value)<=0:
                raise ValueError('Unmatched, duplicate or incomplete verified award on CSV line '+str(n))
            used.add(job)
            found[job]['award']=dict(usd=value,locator=loc,url=url)
    print('Matched reviewer-approved award records:',len(used))
def fetch(c,opt):
    c.autocommit=True
    c.execute("SET default_transaction_read_only=on")
    c.execute("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY")
    try:
        c.execute("SET LOCAL lock_timeout='4s'")
        c.execute("SET LOCAL statement_timeout='240s'")
        ro,db,asof=c.execute("SELECT current_setting('transaction_read_only'),current_database(),to_char(current_timestamp AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI')").fetchone()
        if ro!='on' or db!='tolls':raise RuntimeError('Expected a read-only connection to tolls.')
        print('Reading current screening decisions nationwide...',flush=True)
        found={};reasons={}
        for job,agency,state,title,status,why,year,ref,reference in get_rows(c,'jobs.sql'):
            if not job or status not in ('included','excluded','uncertain'):raise ValueError('Invalid screening job or decision. Export stopped.')
            j=record(job,agency,state,title,year,ref or reference,status,why)
            if job in found and j!=found[job]:raise ValueError('Conflicting screening rows for '+str(job))
            found[job]=j;reasons[job]=why
        print('Distinct jobs:',len(found),dict(Counter(x['status'] for x in found.values())))
        if opt.public:found={k:v for k,v in found.items() if v['status']=='included'}
        if not found:raise ValueError('No matching jobs. Existing files retained.')
        ids=list(found)
        print('Linking solicitation documents...',flush=True)
        refs={};bysource={};seen=set();omitted=0
        for job,sha,url,title,status,ref in get_rows(c,'documents.sql',ids):
            link=urlclean(url,opt.public)
            if url and not link:omitted+=1
            if opt.public and not link:continue
            j=found[job]
            if ref:refs.setdefault(job,set()).add(clean(ref))
            if not link and not sha:continue
            key=(job,link) if opt.public else (job,sha,link)
            if key in seen:continue
            seen.add(key)
            j['documents'].append(document(sha,link,status,title))
            if sha:bysource.setdefault(sha,set()).add(job)
        for job,values in refs.items():
            if len(values)==1 and not found[job]['ref']:found[job]['ref']=next(iter(values))
        print('Source links withheld by URL checks:',omitted)
        if not opt.public:
            for job,sha,loc,quote,decision,reason in get_rows(c,'evidence.sql',ids):
                if reason==reasons[job] and decision==found[job]['status'] and loc:
                    add_excerpt(found[job],sha,loc,quote,'Screening citation')
            for sha,page,excerpt in get_rows(c,'excerpts.sql',ids):
                for job in bysource.get(sha,()):
                    add_excerpt(found[job],sha,'Page '+str(page) if page else 'Location unavailable',excerpt,'Indexed excerpt')
            if c.execute("SELECT to_regclass('toll_history.v92_queue') IS NOT NULL").fetchone()[0]:
                for job,issued in c.execute("SELECT job,min(published)::text FROM toll_history.v92_queue WHERE published IS NOT NULL AND published<=current_date AND lane<>'date_review' GROUP BY job HAVING count(distinct published)=1"):
                    if job in found and not found[job]['year']:found[job]['year']=get_year(issued[:4])
        if opt.verified_awards:attach_awards(opt.verified_awards,found)
        jobs=list(found.values())
        if opt.public:jobs=[j for j in jobs if j['documents']]
        if not jobs:raise ValueError('No records with suitable public links. Existing files retained.')
        jobs.sort(key=lambda j:(-(j['year'] or 0),j['title'].casefold(),j['id']))
        if opt.limit:jobs=jobs[:opt.limit]
        return dict(mode='public' if opt.public else 'database',asof=asof,jobs=finish(jobs,opt.public))
    finally:c.execute('ROLLBACK')

def build(data):
    s=read('page.html')
    for key,file in [('HERO','gantry.webp'),('REGULAR','400Regular.ttf'),('BOLD','700Bold.ttf'),('SERIF','display.ttf')]:
        s=s.replace('@@'+key+'@@',base64.b64encode(asset(file)).decode('ascii'))
    s=s.replace('@@LICENSE@@',(read('plex-license.txt')+'\n'+read('fraunces-license.txt')).replace('--','- -'))
    s=s.replace('@@APP@@',read('app.js'))
    return s.replace('@@DATA@@',json.dumps(data,ensure_ascii=True,separators=(',',':')).replace('<',r'\u003c'))
def write_file(p,content):
    with tempfile.NamedTemporaryFile('w',dir=p.parent,encoding='utf-8',delete=False,newline='') as f:
        f.write(content)
    try:os.replace(f.name,p)
    finally:Path(f.name).unlink(missing_ok=True)
def export(data,out):
    marker='dataworks-historical-rfp-v1'
    out=out.resolve();dest=out/'index.html';sheet=out/'rfps.csv'
    if dest.exists() and ('"mode":"'+data['mode']+'"' not in dest.read_text(encoding='utf8') or marker not in dest.read_text(encoding='utf8')[:800]):raise ValueError('Refusing to replace another index.html. Use --out with a dedicated directory.')
    if sheet.exists() and not dest.exists():raise ValueError('Choose a new directory with --out to preserve the existing CSV.')
    markup=build(data)
    if not data['jobs'] or marker not in markup:raise RuntimeError('Invalid output')
    buf=io.StringIO(newline='');w=csv.writer(buf)
    w.writerow(['id','agency','jurisdiction','title','year','reference','status','topics','source_urls','verified_award_usd','award_source','award_locator'])
    def cell(v):
        if isinstance(v,str) and v.lstrip().startswith(('=','+','-','@')):return "'"+v
        return v
    for j in data['jobs']:
        w.writerow([cell(x) for x in [j['id'],j['agency'],j['state'],j['title'],j['year'],j['ref'],j['status'],' | '.join(j['topics']),' | '.join(dict.fromkeys(d['url'] for d in j['documents'] if d['url'])),*(j.get('award',{}).get(k,'') for k in ['usd','url','locator'])]])
    out.mkdir(exist_ok=True,parents=True)
    write_file(sheet,'\ufeff'+buf.getvalue());write_file(dest,markup)
    print('Exported',len(data['jobs']),'records |',data['mode'],data['asof'])
    print('HTML:',dest,'\nCSV:',sheet)
    return dest
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--public',action='store_true',help='Included, linked listings only. Omit reasons, internal IDs, snippets and query-string URLs.')
    mode.add_argument('--preview',action='store_true',help='Use the historical collector index without contacting PostgreSQL.')
    parser.add_argument('--open',action='store_true',help='Open the completed HTML in the default browser.')
    parser.add_argument('--limit',type=int,help='Limit export to N records ordered by latest recorded year, then title.')
    parser.add_argument('--out',type=Path,help='Dedicated output folder.')
    parser.add_argument('--verified-awards',type=Path,help='Local only. Attach one approved award per job with evidence, using the supplied CSV header.')
    opt=parser.parse_args()
    if opt.verified_awards and (opt.public or opt.preview):parser.error('--verified-awards is available only with a local database export.')
    if opt.limit is not None and opt.limit<1:parser.error('--limit must be at least 1.')
    if opt.preview:
        data=preview()
        if opt.limit:data['jobs']=sorted(data['jobs'],key=lambda j:(-j['year'],j['title']))[:opt.limit]
    else:
        src=ROOT/'pyScripts'/'ScheduledTasks'/'TollsHistory'
        if not (src/'db.py').is_file():parser.error('Start in C:/DataWork/repo/tolls. The existing TollsHistory/db.py is required for database mode.')
        sys.path.insert(0,str(src))
        import db
        with closing(db.connect(ROOT)) as c:data=fetch(c,opt)
    dest=export(data,opt.out or ROOT/('rfp-explorer-preview' if opt.preview else 'rfp-explorer-public' if opt.public else 'rfp-explorer'))
    if opt.open:webbrowser.open(dest.as_uri())
if __name__=='__main__':
    try:main()
    except KeyboardInterrupt:raise SystemExit('Stopped.')
    except Exception as ex:raise SystemExit('Explorer error: '+str(ex)[:600])
