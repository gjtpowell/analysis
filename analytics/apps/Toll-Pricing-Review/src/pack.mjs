import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const read = path => fs.readFileSync('site/'+path)
const uri=(path,mime)=>'data:'+mime+';base64,'+read(path).toString('base64')
let html=read('index.html').toString()
for(const [name,mime] of [['400Regular.ttf','font/ttf'],['700Bold.ttf','font/ttf'],['bridge.svg','image/svg+xml']])
  html=html.replace("url("+name+")","url('"+uri(name,mime)+"')").replace("url('"+name+"')","url('"+uri(name,mime)+"')")
const pngs=[0,1,2,3].map(i=>uri('review-'+i+'.png','image/png'))
html=html.replace('href="review-0.png"','href="#save"').replace("get('save').href='review-'+i+'.png'","get('save').href=pngs[i]").replace('</script>',"const pngs="+JSON.stringify(pngs)+";show(0)\n</script>")
html=html.replace('</html>',"<!-- "+read('OFL.txt').toString().replaceAll('--','- -')+" -->\n</html>")
fs.writeFileSync('Toll-Pricing-Review.html',html)
