"""Run python pack_demo.py to rebuild the offline dashboard from the website files."""
import base64,json
from pathlib import Path
root=Path(__file__).resolve().parent
p=root/'toll-pricing'
read=lambda name:(p/name).read_text(encoding='utf-8')
def uri(name,mime):
    return 'data:'+mime+';base64,'+base64.b64encode((p/name).read_bytes()).decode()
css=read('dashboard.css')
for name,mime in [('400Regular.ttf','font/ttf'),('700Bold.ttf','font/ttf'),('bridge.svg','image/svg+xml')]:
    css=css.replace('url('+name+')','url('+uri(name,mime)+')')
html=read('index.html').replace('<link rel="stylesheet" href="dashboard.css">','<style>'+css+'</style>')
html=html.replace('href="sample.csv"', 'href="'+uri('sample.csv','text/csv')+'"')
sample=json.dumps(read('sample.csv')).replace('<',r'\u003c')
html=html.replace('<script src="dashboard.js"></script>','<script>window.sampleText='+sample+';</script>\n<script>'+read('dashboard.js')+'</script>')
html=html.replace('</html>', '<!-- '+read('OFL.txt').replace('--','- -')+' -->\n</html>')
(root/'Toll-Award-Explorer.html').write_text(html,encoding='utf-8')
