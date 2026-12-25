"""Verify the Chapter 8 CRS subset against a locally installed QGIS API.
Run using QGIS's Python environment (see chapter9/README.txt).
Reports catalogue recognition only; this is not a coordinate-operation test.
"""
import csv, json, re
from pathlib import Path
from qgis.core import QgsApplication, QgsCoordinateReferenceSystem, QgsUnitTypes, Qgis
HERE = Path(__file__).resolve().parent
html = (HERE.parent / '08-coordinate-converter.html').read_text(encoding='utf-8')
definitions = json.loads(re.search(r'const CRS=(\{.*?\});', html, re.S)[1])
app = QgsApplication([], False)
app.initQgis()
rows = []
units = {'deg': 'degrees', 'm': 'meters', 'us-ft': 'feet (US survey)', 'ft': 'feet'}
for code, definition in sorted(definitions.items(), key=lambda item: int(item[0])):
    c = QgsCoordinateReferenceSystem('EPSG:' + code)
    unit = QgsUnitTypes.toString(c.mapUnits())
    # Qt's English labels are used by the shipped QGIS 3.40 test environment.
    passed = (c.isValid() and c.authid() == 'EPSG:' + code
              and c.description() == definition['name']
              and unit == units[definition['unit']]
              and c.isGeographic() == (definition['type'] == 'longlat'))
    rows.append({'epsg': code, 'name': c.description(), 'qgis_unit': unit,
                 'browser_group': definition['group'], 'status': 'pass' if passed else 'review'})
output = HERE / 'qgis_crs_audit.csv'
with output.open('w', encoding='utf-8', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=rows[0].keys())
    writer.writeheader(); writer.writerows(rows)
summary = {'qgis_version': Qgis.QGIS_VERSION, 'checked': len(rows),
           'passed': sum(r['status'] == 'pass' for r in rows),
           'check': 'QGIS validity, authority, name, units and geographic/projected type',
           'scope': 'Chapter 8 selected CRS definitions only; not full QGIS catalogue or operation validation'}
(HERE / 'qgis_crs_audit.json').write_text(json.dumps(summary, indent=2)+'\n', encoding='utf-8')
print(json.dumps(summary))
if summary['passed'] != summary['checked']:
    raise SystemExit('One or more definitions need review.')
