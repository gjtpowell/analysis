"""Recreate four teaching maps using QGIS's documented Natural Earth basemap.
Run with system Python with GDAL and matplotlib installed.
Source: QGIS resources/data/world_map.gpkg; see README_world_map.md alongside it.
Natural Earth 1:10m v4.1.0, simplified by QGIS. No source data redistributed.
"""
from pathlib import Path
import argparse
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon, Rectangle
from matplotlib.collections import PatchCollection
from osgeo import ogr
import numpy as np

parser=argparse.ArgumentParser()
parser.add_argument('--basemap', default='/usr/share/qgis/resources/data/world_map.gpkg')
args=parser.parse_args()
ds=ogr.Open(args.basemap)
if ds is None: raise SystemExit('QGIS world_map.gpkg not found')
out=Path(__file__).resolve().parent.parent/'assets'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'text.color':'#20394a','axes.labelcolor':'#405b6c', 'svg.fonttype':'none'})
def polygons(g):
    if g is None: return
    if g.GetGeometryName() == 'POLYGON':
        ring=g.GetGeometryRef(0)
        if ring is not None: yield np.array(ring.GetPoints())[:,:2]
    else:
        for i in range(g.GetGeometryCount()): yield from polygons(g.GetGeometryRef(i))
def base(ax, bounds, layer='countries'):
    xmin,xmax,ymin,ymax=bounds
    l=ds.GetLayerByName(layer);l.SetSpatialFilterRect(xmin,ymin,xmax,ymax)
    patches=[]
    for f in l:
        g=f.GetGeometryRef()
        if g:
            for a in polygons(g.SimplifyPreserveTopology(.04 if layer=='countries' else .012)):
                if len(a)>3: patches.append(Polygon(a,closed=True))
    l.SetSpatialFilter(None)
    ax.add_collection(PatchCollection(patches,facecolor='#d7e6d9',edgecolor='#869c9e',linewidth=.32,zorder=1))
    ax.set(xlim=(xmin,xmax),ylim=(ymin,ymax),xlabel='Longitude (degrees)',ylabel='Latitude (degrees)')
    ax.set_facecolor('#e9f4f5');ax.grid(alpha=.22,zorder=0)
    for sp in ax.spines.values():sp.set_color('#b8c9cd')
def frame(title,sub,bounds,layer='countries'):
    fig,ax=plt.subplots(figsize=(11,5.6),facecolor='#f7fafb')
    fig.subplots_adjust(left=.09,right=.96,top=.78,bottom=.17)
    fig.text(.06,.93,title,fontsize=22,weight='bold',color='#123149')
    fig.text(.06,.855,sub,fontsize=11,color='#526d7c')
    base(ax,bounds,layer)
    fig.text(.06,.035,'Made with Natural Earth · QGIS world map v4.1.0 source · Simplified teaching illustration',fontsize=9,color='#526d7c')
    return fig,ax
def save(fig,name):
    fig.savefig(out/name,format='svg');plt.close(fig)
fig,ax=frame('Regional reference frames','Illustrative regional examples, not authoritative CRS coverage boundaries.',(-180,180,-65,85))
for lon,lat,label in [(-105,50,'NAD83'),(15,54,'ETRS89'),(135,-25,'GDA2020'),(-60,-15,'SIRGAS 2000')]:
    ax.scatter(lon,lat,c='#007e85',s=60,zorder=3,edgecolor='white')
    ax.annotate(label,(lon,lat),xytext=(0,10),textcoords='offset points',ha='center',weight='bold',color='#123149',bbox=dict(boxstyle='round,pad=.25',fc='white',ec='#b9d7d9'),zorder=4)
fig.text(.96,.8,'WGS 84 / ITRF: global reference families',ha='right',size=10,color='#007e85')
save(fig,'06-datum-regions.svg')
fig,ax=frame('Prime meridians','Historic longitude origins vary; today Greenwich is the common reference.',(-20,35,30,61))
for lon,label,c,loc in [(0,'Greenwich 0°','#007e85',58),(2.337229,'Paris ≈ 2.34° E','#b66332',54),(12.452333,'Rome ≈ 12.45° E','#5367a5',58)]:
    ax.axvline(lon,color=c,lw=2,zorder=3);ax.annotate(label,(lon,loc),xytext=(6,0),textcoords='offset points',va='center',color=c,weight='bold',bbox=dict(fc='white',ec='none',alpha=.9))
save(fig,'07-prime-meridians.svg')
fig,ax=frame('Universal Transverse Mercator zones','Nominal 6° longitude strips; special zones occur in Norway and Svalbard.',(-180,180,-65,84))
for z in range(1,61):
    l=-180+6*(z-1)
    if z%2==0:ax.axvspan(l,l+6,alpha=.07,color='#007e85',zorder=2)
    ax.axvline(l,lw=.40,color='#007e85',alpha=.48,zorder=2)
    if z in [1,10,16,17,20,30,40,50,60]:
        ax.text(l+3,79,str(z),fontsize=8,ha='center',va='center',color='#123149',rotation=90)
ax.axhline(0,color='#007e85',lw=1.2,ls='--')
save(fig,'09-utm-world.svg')
fig,ax=frame('Georgia: two projected grid choices','UTM zone 16N and legacy Georgia West State Plane are distinct CRS definitions.',(-86,-80,30,35.5),'states_provinces')
ax.axvline(-84,color='#007e85',ls='--',lw=2,zorder=3)
ax.text(-85.7,35.08,'UTM 16N',weight='bold',color='#007e85')
ax.text(-83.8,35.08,'UTM 17N',weight='bold',color='#007e85')
# Points from the documented synthetic grid; rectangle enlarged symbolically by marker only.
lon,lat=-84.08+.0135,33.86+.0135
ax.scatter(lon,lat,s=90,color='#bc632a',edgecolor='white',zorder=5)
ax.annotate('Synthetic 100-point grid\nTarget EPSG:2240 (Georgia West)',(lon,lat),xytext=(-85.8,32.2),arrowprops={'arrowstyle':'->','color':'#bc632a'},bbox={'boxstyle':'round,pad=.35','fc':'white','ec':'#d7b99c'},zorder=6)
ax.text(-82.7,32.9,'Georgia',weight='bold',color='#405b6c')
ax.text(-85.8,30.25,'State Plane zone boundaries are not drawn. Confirm the project definition.',fontsize=9,color='#526d7c',bbox=dict(fc='white',ec='none',alpha=.9))
save(fig,'10-state-plane.svg')
