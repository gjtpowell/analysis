"""Educational 2-D NAD83 UTM 16N -> Georgia West State Plane batch example.
Not a survey-grade production workflow. Requires independently verified controls.
Install: python -m pip install pyproj
Run: python utm_to_state_plane.py sample_utm.csv result.csv
"""
import argparse, csv, json, math
from pathlib import Path
import pyproj
from pyproj import CRS, Transformer
from pyproj.aoi import AreaOfInterest
from pyproj.transformer import TransformerGroup, TransformDirection
SRC, DST = CRS.from_epsg(26916), CRS.from_epsg(2240)
AOI = AreaOfInterest(-84.1, 33.8, -84.0, 34.0)

def convert(source, output):
    group = TransformerGroup(SRC, DST, always_xy=True, area_of_interest=AOI, allow_ballpark=False)
    if not group.best_available or not group.transformers:
        raise RuntimeError('Required operation unavailable; inspect PROJ grids and CRS definitions')
    t = group.transformers[0]
    to_geo = Transformer.from_crs(SRC, SRC.geodetic_crs, always_xy=True)
    rows = []
    with open(source, newline='', encoding='utf-8-sig') as f:
        for row in csv.DictReader(f):
            e, n = float(row['easting_m']), float(row['northing_m'])
            if not all(map(math.isfinite, (e,n))): raise ValueError('Non-finite coordinate')
            lon, lat = to_geo.transform(e,n,errcheck=True)
            # Deliberately narrow sample envelope; not a legal zone boundary check.
            if not (-84.1 <= lon <= -84.0 and 33.8 <= lat <= 34.0):
                raise ValueError(f"{row['id']}: outside this demo's geographic envelope")
            x,y = t.transform(e,n,errcheck=True)
            er,nr = t.transform(x,y,direction=TransformDirection.INVERSE,errcheck=True)
            residual = math.hypot(er-e,nr-n)
            if not all(map(math.isfinite,(x,y,residual))) or residual > 0.001:
                raise ValueError(f"{row['id']}: numerical round-trip failure")
            rows.append(dict(id=row['id'],easting_usft=f'{x:.3f}',northing_usft=f'{y:.3f}',roundtrip_m=f'{residual:.9f}'))
    if not rows: raise ValueError('No input points')
    with open(output,'w',newline='',encoding='utf-8') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
    meta=dict(source_crs=SRC.to_string(),target_crs=DST.to_string(),input_units='metres',output_units='US survey feet',axis_order='easting,northing',operation=t.description,pipeline=t.definition,reported_operation_accuracy_m=t.accuracy,pyproj=pyproj.__version__,proj=pyproj.proj_version_str,rows=len(rows),validation='Numerical round trip only; no independently surveyed control points; 2D only.')
    Path(str(output)+'.json').write_text(json.dumps(meta,indent=2),encoding='utf-8')
    print(f'Converted {len(rows)} points; wrote {output} and metadata.')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('source'); p.add_argument('output'); a=p.parse_args(); convert(a.source,a.output)
