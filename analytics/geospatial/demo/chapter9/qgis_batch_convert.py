"""Headless PyQGIS 3.x batch demonstration: EPSG:26916 -> EPSG:2240.
Run using the Python environment supplied by QGIS, not arbitrary Python.
All source coordinates must already be confirmed as NAD83 UTM 16N metres.
"""
import argparse
import csv
import json
import math
import os
import time
from pathlib import Path

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
from qgis.core import (
    Qgis, QgsApplication, QgsCoordinateReferenceSystem, QgsCoordinateTransform,
    QgsFeature, QgsField, QgsGeometry, QgsPointXY, QgsProject,
    QgsVectorFileWriter, QgsVectorLayer
)
from qgis.PyQt.QtCore import QVariant

HERE = Path(__file__).resolve().parent
SOURCE, TARGET = 26916, 2240

def run(source, output):
    started = time.perf_counter()
    output.mkdir(parents=True, exist_ok=True)
    if any((output / n).exists() for n in ("qgis_points.csv", "qgis_points.gpkg", "qgis_run.json")):
        raise FileExistsError("Use a fresh output directory to avoid overwriting results.")
    app = QgsApplication([], False)
    if os.environ.get("QGIS_PREFIX_PATH"):
        app.setPrefixPath(os.environ["QGIS_PREFIX_PATH"], True)
    app.initQgis()
    project = QgsProject.instance()
    ctx = project.transformContext()
    src, dst = [QgsCoordinateReferenceSystem.fromEpsgId(n) for n in (SOURCE, TARGET)]
    if not src.isValid() or not dst.isValid():
        raise RuntimeError("Required EPSG definitions unavailable.")
    transform = QgsCoordinateTransform(src, dst, ctx)
    transform.setAllowFallbackTransforms(False)
    togeo = QgsCoordinateTransform(src, QgsCoordinateReferenceSystem.fromEpsgId(4269), ctx)
    reverse = QgsCoordinateTransform(dst, src, ctx)
    layer = QgsVectorLayer("Point?crs=EPSG:2240", "survey_points", "memory")
    provider = layer.dataProvider()
    provider.addAttributes([QgsField("id", QVariant.String), QgsField("survey_line", QVariant.String)])
    layer.updateFields()
    rows, features, seen = [], [], set()
    with source.open(newline="", encoding="utf-8-sig") as f:
        rd = csv.DictReader(f)
        if not {"id", "easting_m", "northing_m"}.issubset(rd.fieldnames or []):
            raise ValueError("Required columns: id,easting_m,northing_m")
        for row in rd:
            ident = row["id"]
            if not ident or ident in seen:
                raise ValueError("Missing or duplicate point ID")
            seen.add(ident)
            x, y = float(row["easting_m"]), float(row["northing_m"])
            if not all(map(math.isfinite, (x,y))):
                raise ValueError(f"{ident}: nonfinite source coordinate")
            ll = togeo.transform(QgsPointXY(x,y))
            if not (-84.1 <= ll.x() <= -84.0 and 33.8 <= ll.y() <= 34.0):
                raise ValueError(f"{ident}: outside synthetic demo envelope")
            q = transform.transform(QgsPointXY(x,y))
            back = reverse.transform(q)
            err = math.hypot(back.x()-x, back.y()-y)
            if not all(map(math.isfinite, (q.x(),q.y(),err))) or err > .001:
                raise ValueError(f"{ident}: invalid transform or round-trip discrepancy")
            line = row.get("survey_line", "")
            rows.append([ident, f"{x:.6f}", f"{y:.6f}", line, f"{q.x():.9f}", f"{q.y():.9f}", f"{err:.9f}"])
            feature = QgsFeature(layer.fields())
            feature.setAttributes([ident,line])
            feature.setGeometry(QgsGeometry.fromPointXY(q))
            features.append(feature)
    if not rows:
        raise ValueError("Empty input")
    ok, _ = provider.addFeatures(features)
    if not ok:
        raise RuntimeError("Failed to populate point layer")
    layer.updateExtents()
    opts = QgsVectorFileWriter.SaveVectorOptions()
    opts.driverName = "GPKG"
    opts.layerName = "survey_points"
    result = QgsVectorFileWriter.writeAsVectorFormatV3(layer, str(output/"qgis_points.gpkg"), ctx, opts)
    if result[0] != QgsVectorFileWriter.NoError:
        raise RuntimeError(str(result))
    with (output/"qgis_points.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(["id","easting_m","northing_m","survey_line","easting_usft","northing_usft","roundtrip_m"]); w.writerows(rows)
    meta = {"engine":"PyQGIS", "qgis_version":Qgis.QGIS_VERSION, "source_epsg":SOURCE, "target_epsg":TARGET,
            "rows":len(rows), "elapsed_seconds":round(time.perf_counter()-started,6),
            "max_roundtrip_m":max(float(r[-1]) for r in rows), "limitations":"Synthetic 2D same-datum example; not survey certification."}
    (output/"qgis_run.json").write_text(json.dumps(meta,indent=2)+"\n")
    print(json.dumps(meta,indent=2))
    del features, provider, layer, transform, reverse, togeo
    project.clear()
    # QApplication exits on process termination after all local output files close.

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input",type=Path,default=HERE.parent/"georgia_synthetic_100_points.csv")
    parser.add_argument("--output",type=Path,default=HERE/"local_results")
    args = parser.parse_args()
    run(args.input,args.output)
