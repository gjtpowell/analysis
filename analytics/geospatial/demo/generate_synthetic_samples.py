"""Generate synthetic NAD83 geographic points and project to UTM. No field data."""
from pathlib import Path
import csv
from pyproj import Transformer
from utm_to_state_plane import convert
p=Path(__file__).resolve().parent
t=Transformer.from_crs(4269,26916,always_xy=True)
sets=[('sample_utm.csv','result.csv',[(f'P{i+1:02}',lon,lat,'') for i,(lon,lat) in enumerate([(-84.05,33.90),(-84.06,33.91),(-84.04,33.92)])]),('georgia_synthetic_100_points.csv','georgia_proj_reference.csv',[(f'P{r*10+c+1:03}',-84.08+c*.003,33.86+r*.003,f'L{r+1:02}') for r in range(10) for c in range(10)])]
for source,target,points in sets:
    with (p/source).open('w',newline='',encoding='utf-8') as f:
        w=csv.writer(f); w.writerow(['id','easting_m','northing_m']+(['survey_line'] if len(points)==100 else []))
        for id,lon,lat,line in points:
            x,y=t.transform(lon,lat,errcheck=True);w.writerow([id,f'{x:.6f}',f'{y:.6f}']+([line] if line else []))
    convert(p/source,p/target)
