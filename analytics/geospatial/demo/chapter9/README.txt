CHAPTER 9 — GEOSPATIAL AUTOMATION
DataWorksWithAI.com

The included results/ directory contains actual outputs from the demonstration
run on QGIS 3.40.6, GDAL 3.10.3, pyproj 3.7.1 / PROJ 9.6.0 and the JavaScript
engine embedded in Chapter 8 (executed via Node). PostgreSQL/PostGIS was
not available in the test environment; its scripts are provided but unexecuted.

All examples use the same synthetic 100-point CSV in the parent demo directory.
Source: EPSG:26916, NAD83 UTM zone 16N, metres.
Target: EPSG:2240, NAD83 Georgia West, US survey feet.
The sample is intentionally within a narrow rectangle, not an exact zone check.
No Z values, datum change, local site-grid adjustment or survey certification.

WINDOWS
Open a QGIS/OSGeo4W shell supplied with QGIS, cd to the demo/chapter9 directory.
Check that its Python can import qgis.core and osgeo. For installations supplying
python-qgis.bat use the following commands (substitute your QGIS launcher if needed):
  python-qgis.bat qgis_batch_convert.py
  python-qgis.bat qgis_cad_export.py
For ordinary Python/PROJ, install pyproj in your own existing Python environment
if needed. Do not install QGIS through pip.

UBUNTU WITH QGIS ALREADY INSTALLED
cd to demo/chapter9. No containers, virtual environment or automatic upgrades.
  QT_QPA_PLATFORM=offscreen QGIS_PREFIX_PATH=/usr /usr/bin/python3 qgis_batch_convert.py
  /usr/bin/python3 qgis_cad_export.py
The scripts write local_results/ and refuse to overwrite existing outputs.
To rerun, use a new output folder/path or archive your previous outputs first.
Validate local output:
  python validate_transformations.py local_results/qgis_points.csv --report local_comparison.json

POSTGIS (not tested here)
Use an existing dedicated test database with the PostGIS extension enabled.
Run from demo/chapter9 (the CSV path in \copy is relative to your working directory):
  psql -X -h localhost -U sentiment -d geospatial_demo -f run_postgis.sql
Replace the database/host/user with your test environment. No password in code.
The script uses session-private temporary tables and indexes in a transaction.
The output is a client-side postgis_points.csv in the current directory.
Archive previous postgis_points.csv before running; \copy will overwrite it.
No permanent application tables are created. The database/extension must exist.
  python validate_transformations.py postgis_points.csv --report postgis_comparison.json

CAD HANDOFF
Deliver qgis_points.dxf together with qgis_points.json, qgis_points.csv and
qgis_points.gpkg. DXF is a 2D drawing of point entities with no reliable embedded
CRS definition. In CAD assign US survey feet and verify the project definition.
Point IDs and survey-line attributes are in CSV/GPKG rather than DXF entities.
The checked DXF readback verifies coordinates, not survey accuracy or CAD import.

REFERENCE
results/proj_points.csv is the native-PROJ reference rounded to .001 ftUS.
The .002 ftUS Euclidean comparison tolerance accommodates reference rounding;
it is not a surveyed tolerance. QGIS/PostGIS use PROJ, so these comparisons
test implementations, not independent geodetic accuracy.
