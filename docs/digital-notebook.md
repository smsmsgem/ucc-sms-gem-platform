# Digital notebook — staged integration

Current branch only; no production changes or database migration.

## Stage 1–2 first slice
- The original archive is unchanged. The authenticated planner adapter installs a scoped handwriting module in the existing case journal, secretary's minutes and Class Notebook.
- Existing typed fields are retained, optionally shown alongside paper; native date/time and member/metadata controls are unchanged.
- Account-namespaced IndexedDB stores vector strokes and page text independently of legacy typed values. A stable lecture draft UUID is reused by the existing note record when saved. No data is uploaded.
- Pen, pencil, highlighter, stroke eraser, area selection and movement, bounded undo/redo, colour, width, page navigation, paper presets and explicit pan/zoom. Stylus pressure is used when the browser supplies it. Mouse works for testing; finger drawing is opt-in.
- Per-field/per-lecture direct raster PDF download (up to 20 paper pages/30 total export pages) or browser print-to-PDF includes editable paper rendered as images, and visible text. Separate Print meeting with ink and Download meeting PDF actions preserve existing minutes export controls and assemble all current minutes fields in order. Direct export is rasterized and limited to 60 output pages; use browser printing for longer records. A mocked provider-response test exercises correction, insertion and original-stroke preservation without making a paid OCR call.
- Local save failures are visible. The currently loaded page supports offline writing; authenticated HTML is never cached. Fully offline reopening of authenticated HTML is not implemented; never cache private planner HTML.

## Stage 3–4 preview additions
- Server-only Google Cloud Vision adapter and editable recognition review/history; conversion is explicitly disabled by default, requires configured API credentials plus user consent per request, and limits daily per-account and monthly app attempts. No paid calls or provider accuracy claims were made. Only selected ink is rasterized; backgrounds and typed notes are not uploaded. Clinical/patient-identifying content must not be submitted.
- Class Notebook imports PDF (up to 40 pages per file, 20 MB), PNG, JPEG or WebP as individually annotatable local pages, retains the original private file, offers download, and includes annotations in printable pages. The print edition rasterizes the PDF pages, rather than editing the source PDF. All assets remain local.
- Typed page notes coexist with ink. Adds font, size, heading, numbering and alignment controls to existing rich-text fields; editable movable text boxes, simple rectangular/oval diagram labels, arrows, tables and inserted images now share the paper coordinate system with vector ink. The formatting inspector supports object-wide font, size, bold, italic, underline, alignment, colour and highlighting. Text remains editable in the inspector, not a full per-character WYSIWYG editor; long blocks must be resized or split to fit. PDF and full minutes browser print include these objects. Recognition review can insert a text box while preserving the original selected ink.

## Stage 5 cloud sync preview
- Opt-in per notebook or journal field; server derives owner identity from the approved session. Chunked private snapshots store ink, typed content, conversion history and original attachments. Revision checks reject conflicting writes and recovery creates a separate local copy if one exists. Max snapshot 40 MB compressed, 250 MB cloud quota per account; no production connection or storage plan has been activated.
- Local edits are persisted before sync; reconnect, tab visibility and reopening retry persisted opt-in queued changes. While offline the queue waits without issuing network requests, and pending edits are shown as queued rather than synced. An online event during an active upload is retained for the next sync attempt. Legacy records are not silently uploaded. Recovery groups available snapshots by record UUID, downloads and validates every synced section, and writes their ink in one IndexedDB transaction using insert-only keys; an existing local record is recovered as a separate copy. Only previously synced fields can be recovered. The existing legacy record metadata is saved separately in localStorage, so a storage quota or browser interruption between these stores remains a possible recovery failure. Existing account backup/migration is a separate workflow.
- The migration 011 is additive and the route is disabled by default. Test environment alone enables it. Grant scoped runtime access and apply only to an approved isolated preview database before enabling there. Never apply to production before testing and owner approval.

## Release gates (remaining)
1. Physical iPad Apple Pencil and active Android stylus tests: smoothness, palm handling, pressure, zoom/scroll and interruption. Browser automation is not a substitute.
2. Regression suite, case/meeting identity and data-isolation tests; handwriting-only note persistence, mode switching, and multi-page export checks.
3. Recognition provider benchmark with fictional medical handwriting, then an authorized server-only provider configuration, rate limit and consent flow. No fake OCR or automatic external transfer.
4. Validate hybrid movable typed blocks and image/PDF annotations, original PDF retained, complete structured minutes export with real downloaded PDF and device testing.
5. Verify cloud sync end-to-end including cross-device conflict recovery for entire PBL/secretary meeting, concurrent-tab writes, storage quotas, reload and offline queue. Legacy migration is explicitly opt-in.
6. Isolated preview and owner acceptance. Do not merge or migrate production before release criteria pass.

Rollback: revert the feature commit. It adds only a private browser IndexedDB store; original notes and production schema are unchanged. Existing handwritten content remains on the originating device even if this feature is disabled.
