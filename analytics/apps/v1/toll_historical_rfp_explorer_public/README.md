# Historical RFP Explorer

A searchable, self-contained snapshot of the U.S. toll procurement archive for [DataWorksWithAI](https://dataworkswithai.com/). Run it from the same Windows environment you use for Tolls V10.4.1. Python reads the ZIP directly.

## Read the current PostgreSQL data

Save Historical-RFP-Explorer.zip to Downloads and run these commands in PowerShell.

```powershell
Set-Location 'C:\DataWork\repo\tolls'
$explorer = "$env:USERPROFILE\Downloads\Historical-RFP-Explorer.zip"
py -3.11 -B -u $explorer --open
```

The console reports distinct jobs by decision and the final export count. The page opens with **Included** selected when available. Choose **All decisions** to reconcile the total. Re-run the same command for a new snapshot. A page reload alone will not query the database.

The default files are `rfp-explorer\index.html` and `rfp-explorer\rfps.csv` under the current directory. Keep both private and out of public repositories. The HTML contains the entire export, including jobs hidden by the active filters. The CSV is a companion export. Editing it does not change the page.

You can keep the ZIP in your repository and change $explorer to point to it. If you prefer to extract the ZIP into a folder, pass that folder to Python instead of the ZIP. Keep the working directory at the tolls repository root.

## Find and compare projects

1. Search for an agency, project, reference or phrase such as **toll collection**. Each search term must appear in the indexed material. This includes short extracts where available. The page does not search entire PDFs.
2. Narrow the results by jurisdiction, agency, year, project type or screening decision. **Clear filters** includes all exported decisions.
3. Select a listing. **Sources** shows available solicitation links and any matching passages. **Similar** ranks projects within your filtered results by shared title terms and suggested topics. Broaden your filters if needed.
4. Bookmark projects and choose **Compare** to review two or three side by side. Saved selections stay in this browser where storage is available. Public selections may reset when the snapshot changes.
5. Use **Export CSV** to download all matching records across pages. Use **Print record** from Overview to print or save one record as a PDF.

## Prepare a small website sample

After setting $explorer and the working directory above, run the following command.

```powershell
py -3.11 -B -u $explorer --public --limit 50 --open
```

This creates `rfp-explorer-public\index.html` and a companion CSV. The export keeps up to 50 included jobs with eligible HTTPS solicitation links, ordered by recorded year descending and title. It removes internal job IDs, screening reasons, excerpts, document titles, parse statuses and reviewed awards. It excludes links with query strings, fragments or embedded credentials. Some legitimate sites require such links and will be omitted.

Review the remaining titles, references and source URLs before publication. Inclusion describes relevance to tolls, not approval to publish. Upload only the reviewed public **index.html** to a dedicated website folder. No server-side code, database credentials, CSS files, image files or CSV uploads are needed. Anyone receiving the page can extract all its records. No upload happens automatically.

## Offline preview

```powershell
py -3.11 -B -u $explorer --preview --open
```

Alternatively, extract the package and open `preview/index.html` directly. The preview contains 54 historical entries from your Tolls History V3 collector index with archived URLs and selected PDF excerpts. Jurisdictions were assigned from the agencies. Some references are archive codes. The preview is separate from both PostgreSQL exports. A database error never triggers a fallback to the preview.

## Interpretation and data sources

- The current screening view is `toll_history.rfp_screening`. One result represents one distinct screening job. Separate historical jobs may refer to the same underlying procurement. Only records in this view are in scope.
- The recorded year comes from `toll_history.procurement`. The private export can also use a single eligible publication date from `toll_history.v92_queue` when available. Missing years appear as Undated. A year does not establish a current bidding deadline.
- The exporter links solicitation documents by job through `toll_history.source`, with metadata from `collector_parse` and `collector_solicitation`. Links reflect the archive and may expire, move or require registration. The exporter does not fetch documents.
- Current screening citations require a matching revision, decision, reason and document. Local results can also include short extracts from `collector_facts`. Indexed excerpts are separate from the evidence used for a screening decision. Each job shows at most four passages.
- Project types are title-based suggestions. Similarity is a keyword and topic comparison. Check the original documents for exact scope.
- Automatic price extractions are excluded. Amounts in original source text may still be unverified. To show independently checked awards in the private export, copy the included verified-awards-template.csv, enter the exact database job ID from the private CSV, a positive USD amount in decimal notation, a source URL, a page or section locator and **yes** in the verified column. The importer checks format and matching, leaving factual verification to the reviewer. It accepts one approved award per job and rejects duplicate or unmatched approved rows.

```powershell
py -3.11 -B -u $explorer --verified-awards '.\verified-awards.csv' --open
```

## Operation and troubleshooting

- Requires your existing `pyScripts\ScheduledTasks\TollsHistory\db.py`, its psycopg 3 environment and its connection settings for the tolls database. Use the interpreter that runs your pipeline. The ZIP contains no credentials. The preview only needs Python 3.11 or an extracted HTML file.
- The exporter checks the database name and runs a read-only, repeatable-read transaction, then rolls it back. Lock timeout is 4 seconds and statement timeout is 240 seconds. No GPU, Ollama, model calls, scheduling changes or database writes are involved.
- If the database is offline, check the same connection you use for the pipeline. For a timeout, retry when the database is less busy. The optional limit controls snapshot size after matching. It does not reduce every SQL query.
- To keep an earlier snapshot, specify a new dedicated output directory with `--out 'C:\DataWork\RFP-review'`. Each successful run replaces the two generated files for that mode in the selected folder. Keep your own CSV edits elsewhere. Check the printed paths and timestamp before using an existing file after an error.
- The SQL and export logic were tested with representative PostgreSQL test tables. The live database connection must run on your machine. No live PostgreSQL data is bundled.
- Source code is in __main__.py and src. The gantry image is an AI illustration. Fraunces and IBM Plex fonts and their license texts are embedded for offline viewing.
