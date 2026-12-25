"""Compare candidate CSV outputs against a PROJ reference, matched by point ID."""
import argparse,csv,json,math
from pathlib import Path
HERE=Path(__file__).resolve().parent
def read(path):
    points={}
    with path.open(newline='',encoding='utf-8-sig') as f:
        for r in csv.DictReader(f):
            key=r['id']
            if not key or key in points: raise ValueError(f'{path}: duplicate or missing id')
            x,y=(r['easting_usft'],r['northing_usft']) if 'easting_usft' in r else (r['converted_x'],r['converted_y'])
            pair=(float(x),float(y))
            if not all(map(math.isfinite,pair)): raise ValueError(f'{path}: nonfinite coordinates')
            points[key]=pair
    if not points: raise ValueError(f'{path}: no points')
    return points
def compare(reference,candidate,tolerance=.002):
    a,b=read(reference),read(candidate)
    if a.keys()!=b.keys(): raise ValueError(f'{candidate}: missing IDs {sorted(a.keys()-b.keys())}; extra IDs {sorted(b.keys()-a.keys())}')
    dif=[math.dist(a[k],b[k]) for k in a]
    return {'file':candidate.name,'points':len(dif),'max_difference_usft':max(dif),'rmse_usft':math.sqrt(sum(x*x for x in dif)/len(dif)), 'tolerance_usft':tolerance,'passed':max(dif)<=tolerance}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('candidates',nargs='+',type=Path);p.add_argument('--reference',type=Path,default=HERE.parent/'georgia_proj_reference.csv')
    p.add_argument('--report',type=Path);p.add_argument('--tolerance',type=float,default=.002)
    a=p.parse_args()
    if not math.isfinite(a.tolerance) or a.tolerance<0: p.error('tolerance must be nonnegative and finite')
    report=[compare(a.reference,c,a.tolerance) for c in a.candidates]
    s=json.dumps(report,indent=2);print(s)
    if a.report:a.report.write_text(s+'\n')
    raise SystemExit(0 if all(r['passed'] for r in report) else 1)
