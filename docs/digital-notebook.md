# Digital notebook — staged integration

Current branch only; no production changes or database migration.

## Stage 1–2 first slice
- The original archive is unchanged. The authenticated planner adapter installs a scoped handwriting module in the existing case journal, secretary's minutes and Class Notebook.
- Existing typed fields are retained, optionally shown alongside paper; native date/time and member/metadata controls are unchanged.
- Account-namespaced IndexedDB stores vector strokes and page text independently of legacy typed values. A stable lecture draft UUID is reused by the existing note record when saved. No data is uploaded.
- Pen, pencil, highlighter, stroke eraser, area selection and movement, bounded undo/redo, colour, width, page navigation, paper presets and explicit pan/zoom. Stylus pressure is used when the browser supplies it. Mouse works for testing; finger drawing is opt-in.
- Per-field/per-lecture browser print-to-PDF includes editable paper rendered as images, and visible text. This is not yet full structured minutes PDF export.
- Local save failures are visible. The currently loaded page supports offline writing; authenticated HTML is never cached. Full offline reopening and cross-device sync are not implemented in this slice.

## Stage 3–4 preview additions
- Server-only Google Cloud Vision adapter and editable recognition review/history; conversion is explicitly disabled by default, requires configured API credentials plus user consent per request, and limits daily per-account and monthly app attempts. No paid calls or provider accuracy claims were made. Only selected ink is rasterized; backgrounds and typed notes are not uploaded. Clinical/patient-identifying content must not be submitted.
- Class Notebook imports PDF (up to 40 pages per file, 20 MB), PNG, JPEG or WebP as individually annotatable local pages, retains the original private file, offers download, and includes annotations in printable pages. The print edition rasterizes the PDF pages, rather than editing the source PDF. All assets remain local.
- Typed page notes coexist with ink. Full freely positioned rich-text/diagram elements and typography controls are still pending.

## Release gates (remaining)
1. Physical iPad Apple Pencil and active Android stylus tests: smoothness, palm handling, pressure, zoom/scroll and interruption. Browser automation is not a substitute.
2. Regression suite, case/meeting identity and data-isolation tests; handwriting-only note persistence, mode switching, and multi-page export checks.
3. Recognition provider benchmark with fictional medical handwriting, then an authorized server-only provider configuration, rate limit and consent flow. No fake OCR or automatic external transfer.
4. Hybrid movable typed blocks and image/PDF annotations, original PDF retained, complete structured minutes export.
5. Additive account-owner scoped synchronization migrations and revision/conflict handling; explicit opt-in migration of existing browser data; storage quota/recovery.
6. Isolated preview and owner acceptance. Do not merge or migrate production before release criteria pass.

Rollback: revert the feature commit. It adds only a private browser IndexedDB store; original notes and production schema are unchanged. Existing handwritten content remains on the originating device even if this feature is disabled.
