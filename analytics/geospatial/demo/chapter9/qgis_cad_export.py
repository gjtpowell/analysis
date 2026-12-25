"""Export an already transformed QGIS GeoPackage to a DXF point drawing.
Requires the GDAL Python bindings supplied with QGIS. No coordinate conversion
occurs here. DXF generally does not store a usable CRS; deliver the manifest.
"""
import argparse
import json
import math
from pathlib import Path
from osgeo import ogr, osr, gdal

HERE=Path(__file__).resolve().parent
def export(source, output):
    if output.exists() or output.with_suffix(".json").exists():
        raise FileExistsError("Use a fresh DXF output path")
    output.parent.mkdir(parents=True,exist_ok=True)
    ds=ogr.Open(str(source),0)
    if ds is None: raise ValueError("Could not open source GeoPackage")
    layer=ds.GetLayerByName("survey_points")
    if layer is None: raise ValueError("Missing survey_points")
    expected=osr.SpatialReference(); expected.ImportFromEPSG(2240)
    srs=layer.GetSpatialRef()
    if srs is None or not srs.IsSame(expected): raise ValueError("Expected EPSG:2240")
    driver=ogr.GetDriverByName("DXF")
    if driver is None: raise RuntimeError("GDAL DXF driver unavailable")
    target=driver.CreateDataSource(str(output))
    if target is None: raise RuntimeError("Could not create DXF")
    out=target.CreateLayer("entities",geom_type=ogr.wkbPoint)
    original=[]
    for f in layer:
        geom=f.GetGeometryRef()
        if geom is None or geom.GetGeometryName()!="POINT": raise ValueError("Expected Point")
        original.append((geom.GetX(),geom.GetY()))
        item=ogr.Feature(out.GetLayerDefn()); item.SetGeometry(geom.Clone())
        item.SetField("Layer","SURVEY_POINTS")
        if out.CreateFeature(item)!=0: raise RuntimeError("Failed DXF point")
    item=None; out=None; target=None; ds=None
    check=ogr.Open(str(output),0); points=[]
    for f in check.GetLayer(0):
        geom=f.GetGeometryRef()
        if geom and geom.GetGeometryName()=="POINT": points.append((geom.GetX(),geom.GetY()))
    if len(points)!=len(original) or not points: raise RuntimeError("DXF readback count mismatch")
    dif=max(math.dist(a,b) for a,b in zip(sorted(original),sorted(points)))
    if dif>.001: raise RuntimeError("DXF readback coordinate mismatch")
    meta={"source_epsg":2240,"drawing_units":"US survey foot (1200/3937 metre)",
          "point_count":len(points),"readback_max_difference_usft":dif,"gdal_version":gdal.VersionInfo("RELEASE_NAME"),
          "limitations":"2D point entities only. CRS and units must be assigned in CAD; IDs/attributes remain in CSV and GeoPackage. No site-grid rotation or ground scale applied."}
    output.with_suffix(".json").write_text(json.dumps(meta,indent=2)+"\n")
    print(json.dumps(meta,indent=2))

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--input",type=Path,default=HERE/"local_results/qgis_points.gpkg")
    p.add_argument("--output",type=Path,default=HERE/"local_results/qgis_points.dxf")
    a=p.parse_args(); export(a.input,a.output)
