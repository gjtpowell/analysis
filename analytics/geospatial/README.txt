DATAWORKSWITHAI — GEOSPATIAL KNOWLEDGE CENTER
Full revision: 2026-12-25

DEPLOYMENT
Back up the current geospatial folder. Unzip and upload the entire geospatial/
folder alongside engineering.html. Preserve assets/ and demo/.
Both index.html and geospatial.html are identical landing pages within that
folder. Keep the existing website link to the correct landing page. The older
geospatial.old.html and geospatial.disabled.html files from the supplied ZIP
are not included; do not publish those superseded copies.
Standard URL: https://dataworkswithai.com/geospatial/
Interactive converter: https://dataworkswithai.com/geospatial/08-coordinate-converter.html
QGIS and PostGIS workflow: https://dataworkswithai.com/geospatial/09-geospatial-automation.html
If the existing landing page is elsewhere, preserve its relative directory
structure or update the links. Do not overwrite unrelated website files.

WHAT CHANGED
All nine chapters, both landing pages and SOURCES.html were revised.
The existing design, all 25 illustration topics and the live Chapter 8
converter are retained. Four map illustrations were regenerated using QGIS's
documented Natural Earth-derived world map; the other 20 SVGs and the 100-point
QGIS PNG plot are retained. The four maps have a documented reproduction script.
Every chapter introduces Georgia independently, states its purpose and
concludes with a practical engineering action. Obsolete vendor references
were removed. QGIS/PROJ/EPSG references, license notices, and the synthetic
data generation procedure remain available on SOURCES.html.
The 193 selected browser CRS definitions were verified against the actual
QGIS 3.40.6 API for authority, name, unit and geographic/projected status.
Download the audit CSV, JSON summary and reproduction script in demo/.
The verified subset is not the entire QGIS CRS catalogue. It is not separately
sold or offered as a replacement for the EPSG registry.

LIVE DEMONSTRATION
Chapter 8 runs entirely in the browser, with no Python server. Click
Load Georgia example for one point or Run 100-point survey demo for the full
CSV. Visitors can also upload their own CSV and download converted output.
The offline browser engine is independent of native PROJ and unchanged from
the previously tested Chapter 9 package. It supports selected 2D, same-datum
conversions only; not vertical changes, datum shifts, epochs or local site grids.
Optional Proj4js loads from a CDN only on request.

CHAPTER 9
Includes actual PyQGIS 3.40.6 execution results: all 100 points converted,
CSV and GeoPackage generated. GDAL DXF exported and read back all 100 point
entities. Native PROJ 9.6.0 and Chapter 8 JavaScript were compared by point ID
using a numerical demonstration tolerance of 0.002 US survey feet.
PostGIS scripts are included but not executed. Follow demo/chapter9/README.txt
to run QGIS and PostGIS on your own system. Static website pages do not execute
the backend scripts or connect to a database. DXF is a 2D point drawing; use
the accompanying CRS and unit metadata and verify CAD import.

VALIDATION THIS REVISION
12 HTML files, 372 local references/anchors, 9 chapter cards, all 25 visuals
present. Four regenerated map SVGs rendered and visually reviewed.
All 193 QGIS CRS definition checks passed. NAVD88 height and MSL height
definitions were separately recognized. JavaScript was byte-for-byte unchanged
and its actual calculation function was rerun on 100 points; max difference
from rounded native PROJ reference about 0.000665 US survey feet. Invalid
numeric input, mixed datums and out-of-area coordinates were rejected.
GeoPackage integrity OK. CSV outputs contain 100 rows.
Full hosted page rendering, optional CDN, PostGIS and customer CAD import
have not been tested in this revision. Numerical agreement is not certified
survey accuracy.

SOURCE AND RIGHTS
SOURCES.html documents the original project illustrations, new map provenance,
sample-generation code and open-source software references. IOGP owns the
EPSG Dataset and it is subject to its terms of use; do not resell the dataset.
Retain attribution and license notices. No third-party software binaries or
complete registry are redistributed. This is a technical provenance review,
not formal rights clearance of all earlier material or a legal opinion.
