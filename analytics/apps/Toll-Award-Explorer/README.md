# Toll award explorer for DataWorksWithAI

## Add the demo to a website

1. Copy just the **toll-pricing** directory into the public web root alongside the site's other pages. Preserve filenames. No installation, database connection, login or build step is needed.
2. Add this link to the engineering page or menu if the site is served from the domain root.

   ```html
   <a href="/toll-pricing/">Explore toll awards and cost per lane</a>
   ```

3. Publish with the usual website workflow. Open the new page and verify the initial 12 comparable retrofit awards and 2 excluded records. For a local test, run `python -m http.server 8000 --bind 127.0.0.1` from this directory, then open http://127.0.0.1:8000/toll-pricing/ in a browser.

Only publish the **toll-pricing** folder. Every file you serve, including the CSV and the rows excluded from calculations, is downloadable. Keep internal records and credentials out of this folder. The public demo contains 28 fictional rows in three scopes across six states, covering 2022–2026.

## Show a prospect

Open the standalone HTML directly, or load the web page. Select a project scope, click any point and compare cost per lane with the median. Vary the lane count, check Vendors, then open Review to see excluded awards. Print report uses the selected filters and table. Export CSV exports the active table. A vendor export is a summary and cannot be loaded as individual awards.

## Data and calculations

The web version reads **sample.csv** on load. Replace that file with the same ten columns in the same order to refresh the data. Use UTF-8, one unique ID per line, a four-digit year, a two-letter uppercase state code, positive whole numbers for lanes and bidders, and plain dollar amounts without currency symbols or thousands separators. Quote fields containing commas. Leave review_note blank for comparison candidates. Notes, nonpositive awards and amounts at or above $10 billion trigger exclusion. This simplified rule does not verify awards. Use fictional or public, authorized data only. Revise the fictional labels and provenance before presenting verified records.

Unit cost equals award dollars divided by lanes. The scenario multiplies the median unit cost by the selected number of lanes. Each award has equal weight. The middle 50% uses linearly interpolated quartiles of the unit costs, scaled by the same number of lanes. It describes the sample, not a forecast interval. The demo withholds estimates for fewer than three comparables. Costs are nominal and the illustration omits differences in fixed costs, equipment, contract terms and inflation.

Open local CSV temporarily replaces the data in that browser tab. No records are uploaded. Reload to restore the sample. This demonstration is intended for small datasets. Run `python pack_demo.py` to rebuild the single-file offline edition after changing the site. The optional packer uses only the Python standard library.

DM Sans is included under the SIL Open Font License in toll-pricing/OFL.txt.
