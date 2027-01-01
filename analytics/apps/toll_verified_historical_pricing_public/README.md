# Verified Historical Pricing | GitHub Pages edition

Upload the entire **verified-pricing** directory to your website's published directory, preserving these two names and their case.

- index.html includes the app, all styles, fonts, font licenses and an illustrative road image.
- prices.csv supplies all price records. The browser fetches it from the same directory.

There are no database calls, credentials, Python scripts, backend or external assets. Everything in this directory is public once you publish it, including any records excluded from the charts. Only upload data approved for release.

## Try it locally

Extract the ZIP. Open **verified-pricing/index.html**, select **Open CSV** and choose **prices.csv** from the same folder. The selection stays in your browser. On GitHub Pages the CSV loads automatically over HTTPS.

For the automatic loading experience on Windows, open PowerShell in the extracted verified-pricing directory and run the following optional development server.

```powershell
py -3.11 -m http.server 8088 --bind 127.0.0.1
```

Visit http://127.0.0.1:8088/ and press Ctrl+C in PowerShell when finished. No server needs to be installed on GitHub Pages.

## Explore the data

Use Overview to inspect bid ranges. Select a project for exact prices, firms, source links and proof details. Prices lists each amount. Select + on two or three projects and open Compare. Searches apply to the overview and price register. Compare uses all accepted prices for each selected project. Export CSV downloads all matching records, or the excluded rows report in Verification.

The included sample is drawn from the Maine Turnpike Authority bid tabulations in the Tolls History V3 archive. It contains 308 submitted bids for 112 projects, including roadway and construction work, with event years 2018 through 2026. Five additional parsed bids lacked reconciled detail and were left out. No assumption about winners or amounts paid is made. The sample is incomplete and unadjusted for inflation. Work type classification uses title keywords. Archived URLs may change.

During preparation, each bid was matched to the contract ID, firm, amount on the first page and a unique detailed total in a stored PDF whose SHA-256 matched the archive. The 18,772 corresponding line extensions were checked against quantities and unit prices and summed to the bids. No external PDF downloads are required when the site loads. The browser checks the CSV against the fingerprints embedded in this HTML. This detects edits to the sample if the HTML remains unchanged. It does not authenticate the publisher.

## Update the website CSV

You can use a subset of the included rows. Preserve the exact field contents, including trailing zeros and references. A spreadsheet may change numbers automatically, so import as text. Save UTF-8 comma-delimited CSV, quoting fields containing commas or double quotes. Keep the supplied 15 column names. Test using Open CSV and Verification before replacing prices.csv on GitHub. A visitor opening a local file does not modify the site.

For new prices independently checked by your team, enter one row per bidder, project and price type. Use the following fields.

- agency, state, reference, year, project, vendor identify the record. Use a four-digit year.
- price_type is bid or award. These are displayed separately. Use award only when supported by an award notice.
- amount_usd is a positive decimal with up to two decimal places, no dollar sign or separators. Amounts above $10 billion require separate investigation.
- line_count and line_total_usd may both be blank for a reviewed record. If provided, use a positive integer and the matching total.
- source_url must be a public HTTPS link without credentials, query parameters or a fragment. locator identifies the page, row or section.
- verification is reviewed for your new entries. Complete reviewed_by with a public reviewer identifier and reviewed_on with the actual review date in YYYY-MM-DD format. Use archive only for the original unchanged sample.

Reviewer-confirmed rows rely on your team's attestation. The app checks required fields and amounts but cannot authenticate a reviewer or independently verify a new source. Avoid publishing any private notes or identifiers. Use at most 15,000 rows and 12 MB. PostgreSQL exports are internal files with their own structure and are not needed to operate this site.
