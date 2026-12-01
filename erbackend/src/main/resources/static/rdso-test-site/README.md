# RDSO crawler test site

This folder is a small static fixture that stands in for the real RDSO
drawing site (`http://10.100.2.4/drawing/frmLink.aspx`), which is not
reachable from this environment ("private access"). It exists only so
`RdsoCrawlerService` has a real, always-reachable HTTP target to crawl
end-to-end during local testing.

## Why more than one HTML file

`RdsoCrawlerService` does a fresh, independent HTTP GET for every hop (entry
→ category → subhead → drawing → file) and parses each response with Jsoup —
there is no JavaScript execution, so a single physical file can't return
different content for different URLs. That's why this fixture is a small file
tree rather than one page.

## Layout (mirrors the exact selectors + markup `RdsoCrawlerService` looks for)

```
index.html                              entry page:      div.descrip2 a[href]      -> category pages
category-bridges.html / category-track.html   category:  div.descrip1 a[href]      -> subhead pages
                                                         name from span[id*=lblItem]
subhead-psc-girders.html / subhead-rail-fittings.html    subhead: a[href*='frmDrawingView.aspx'] -> drawing pages
                                                         name from span[id*=lblSubHead]
                                                         each drawing row: <div class="descrip1"><u>..<a>DRAWING-NO</a></u> Title</div>
                                                           drawing_key/name = anchor text (DRAWING-NO)
                                                           description/title = div.descrip1 own-text (Title)
drawing-105/frmDrawingView.aspx         drawing page:     a[href], object[data], input#hndfilepath -> file
drawing-201/frmDrawingView.aspx                           span[id*=lblDrawingDesc] -> description fallback
files/psc-box-ga.pdf                    downloadable file (valid minimal PDF, real bytes to hash/store)
files/rail-fastening.pdf
```

Resulting catalog: 2 categories (Bridges, Track) → 1 subhead each → 1 drawing
each → 1 file each. Expect drawing `RDSO/BR/STD/105` with title
"General Arrangement Drawing for PSC Box (Span 3.0m)" and `RDSO/T-201` with
title "Rail Fastening Assembly Standard".

## Wiring it up

The crawler reads its entry point from `rdso.crawler.entry-url` and only
follows links on `rdso.crawler.allowed-host`
(`swrbackend/src/main/resources/application.properties`, currently pointed at
the real private host `10.100.2.4`). To point it at this fixture instead,
without touching the committed file, start the backend with:

```
--rdso.crawler.entry-url=http://localhost:8080/rdso-test-site/index.html
--rdso.crawler.allowed-host=localhost
```

(or the equivalent `RDSO_CRAWLER_ENTRY_URL` / `RDSO_CRAWLER_ALLOWED_HOST`
environment variables, or `-D` JVM system properties — Spring Boot's relaxed
binding accepts any of these). Adjust the port if the backend isn't on 8080.

## Running a test crawl

1. Start `swrbackend` with the overrides above.
2. Log in to SWR PMIS as an `IT Admin` user and open **RDSO Digital
   Library**.
3. Click **Sync Now** (queues `POST /api/rdso/admin/crawl`), then **Import
   Status** to watch the run go `RUNNING` → `SUCCEEDED` with
   `totalCategories=2`, `totalSubheads=2`, `totalDrawings=2`,
   `downloadedFiles=2`.
4. Back in the library, the Category Tree should now show **Bridges** and
   **Track**, each expandable to its one subhead, each subhead listing its
   one drawing, each drawing's file viewable/downloadable/mailable for real.
5. To exercise the "changed file" / archive path: replace the bytes of
   `files/psc-box-ga.pdf` with different content (any valid PDF works — the
   `make_test_pdf.js` generator used to build these can be re-run with
   different text) and click **Sync Now** again. The next run should report
   `changedFiles=1`, the old file row should flip to `archived`, and the new
   one becomes `current`.
6. To exercise the "unchanged" path, just click **Sync Now** again without
   modifying anything — the run should report `downloadedFiles=0,
   changedFiles=0` since the ETag/Last-Modified/Content-Length the static
   server reports won't have changed.

## Before shipping to production

Delete this folder (or exclude `static/rdso-test-site/**` from the build) —
it is test-only content and should not ship inside the production JAR.
