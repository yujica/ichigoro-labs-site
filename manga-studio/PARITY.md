# 3 production-app comparison and acceptance matrix

Observed on 2027-01-01 (JST) using an isolated Chromium instance on Mac mini; no account login or user data, only public demo interactions. This is independent implementation, not redistribution of original code, assets, example projects, or interface. Reference versions can change.

- CHARACTER BASE v1.21.0: https://character-base-app.heychuhbj.workers.dev/
- MANGA MASTER BASE v0.75.0: https://manga-master-base-app.heychuhbj.workers.dev/
- MANGA BLOCKING v1.50.1: https://manga-blocking-app.heychuhbj.workers.dev/

Acceptance criterion: equivalent or better practical workflow, not a visually identical UI. Mark unverified functions explicitly; this release does not establish 100% parity.

| Observed workflow | Studio V2 implementation | Evidence |
|---|---|---|
| 70 structured profile fields, custom fields, field statuses, filled filter, tags | all four profile groups, custom fields, fixed/confirmed/draft, metadata, history | v2-smoke: fields, lock, tags; other controls implemented |
| Independent variants/world lines, timeline, work roles | cloned variant field records, comparison, explicit apply excluding locked fields, timeline and work roles | migration-parity: independent variant persisted |
| Reference image library, categories, prompts, ratings | asset browser, custom categories, owners, search, prompt CRUD, ratings and copy | v2-smoke: prompt CRUD/rating; mac-smoke: uploaded reference |
| Relationships and diagrams | multiple named graph arrangements, links and export | mac-smoke: relations; multiple diagram export not separately exercised |
| Character production material, TXT/CSV/ZIP, import preview, recovery | dossier Markdown, CSV, images+data ZIP, CSV/TXT preview, own character ZIP, trash | v2-smoke: workspace ZIP; character ZIP and CSV import need direct UI tests |
| Work design, chapter plot, page plot, story/final versions | chapter and page candidates, immutable revision history, explicit adoption, notes, publish guard, read-through, design/foreshadow/rules | v2-smoke: project fields, page adoption; migration-parity: chapter plot and publish guard |
| AI response inbox and official adoption | raw paste/file import, pending/registered/reference/archive, explicit assignment and adoption | v2-smoke: inbox to candidate, no automatic adoption |
| Cross-work resource search and AI request | search by work, type and text, source navigation; official data, rules and cast included in request | migration-parity: cross-work search/nav; more direct request and file tests pending |
| Blocking: page and panel composition | original 2D skeleton, pose templates, custom rectangular split/merge/resize/free-add, multiple figures and body parts, text bubbles, SFX | mac-smoke: figure/pose; v2-smoke: split, overlays and undo/redo |
| Blocking quality checks and production package | art/dialogue/thumbnail inspection, replacement images, PNG, Markdown instructions, ZIP including page data and refs | v2-smoke: inspection, art ZIP; individual replacement and drag gesture checks pending |
| Transfer between three production workflows | one local workspace with shared IDs and data; direct page edition/candidate transfer instead of external files; own project/board/character/workspace imports | v2-smoke: board candidate export and ZIP roundtrip; reference app file interoperability not established |
| Storage and actual V1 upgrade | IndexedDB, theme, backup/restore, no third-party requests, preserving V1 schema and original IDs | migration-parity: actual V1 code and stored data migration; mac-smoke: backup/restore |
| Mobile | original responsive UI, 390px headless Chrome | 10 additional routes no horizontal overflow; real iPhone Safari, touch gestures, install/offline behavior unverified |

## Release verification

Run on isolated local browser, avoiding external CI and external network requests:
- `node tests/mac-smoke.cjs`
- `node tests/v2-smoke.cjs`
- `node tests/migration-parity.cjs`

Use environment variables PUPPETEER_MODULE and CHROME_HEADLESS_SHELL pointing to installed Puppeteer and Chrome Headless Shell. Tests use loopback only. The migration test reads the exact V1 Git commit and uses the same origin to upgrade the actual IndexedDB.

Known unverified scope: third-party backup and exchange file formats, all of the reference apps' nuanced gestures and edge cases, semantic (as opposed to structural) consistency review, full fidelity of reference image handling, real-device Safari. Do not label this as full parity until those comparisons are completed. The published app uses distinct original design and original sample material.

## 2027-01-01 independent second inspection

Fresh isolated Chromium profiles and public sample data only. Inspected local record structures and native export actions. No source, sample data, or images from the other products are bundled.

* CHARACTER BASE full ZIP v2 contains manifest and store data with separate original and thumbnail entries. The observed settings rows link a character, variant and world, with separate confirmation and lock state. The sample contains 24 rows for two people. Combined world overrides, relation change history, and fully compatible import remain open. Matching field counts alone do not establish parity.
* MASTER BASE sample backup requires a second save action. Its proposal, adoption and manuscript records are separate. Adoption rows include previous and new proposal references and timestamp. Studio now logs page adoption transitions including removal. Prior timestamps cannot be reconstructed. Separate manuscript snapshots with revision reasons and per-source AI permissions need further checks.
* BLOCKING stores page dimensions and layer order, panel point lists, overflow and lock state, independent figure framing, and dialogue/narration, speaker and tail type. Studio rectangular splits and overlay positioning do not cover all those states. Test diagonal panel editing, stacking order, locks, overflow, framing and tail controls separately. Sample-only backup did not expose an export action in the tested path. Test a new blank project separately.

## Panel workflow comparison, January 1

Inspected the shape, split, background and additional controls separately in fresh Blocking editor sessions. The reference shows linked edges by default, split by original position, seven background modes, optional frame, geometry lock and overflow. Its additional menu also lists stacking, camera and bleed controls.

Studio now includes independent corner and edge movement within each rectangle, clipped content, optional frame, geometry lock, overflow, position-aware rectangular splits, and seven background treatments with metadata. The V2 smoke suite drags a corner with the mouse, checks hit testing and a clean canvas pixel outside the polygon, validates normalization and reset, compares seven render outputs, checks the lock and split placement, then verifies style persistence after reload. Remaining comparisons include adjacent linked edges, geometric subdivision of deformed panels, layer ordering, bleed, exact overflow interaction, and mobile touch. Visual styles are original.

## Layering, bleed and neighboring edges

Inspected Blocking's additional panel controls on a fresh sample. Selected frontmost and opened the bleed menu, which offers four directions and undo. Shape mode starts with neighbor linking enabled. Studio's layer changes preserve script sequence and use the same panel stack for hit testing and painting. The four edge controls extend to page bounds, and each can be toggled independently. Neighbor linking covers adjacent parallel edges with matching or shorter spans, excluding locked or bleeding neighbors. The toggle is session-only. Arbitrary edge intersections, linked outward growth past the starting rectangle, reference-specific gesture details and iPhone Safari remain open.

V2 smoke checks cover mouse drag of the top panel's lower edge, two adjacent panels following at a constant gap, a locked neighbor, opt-out and undo. Overlapping panels are tested with all four stacking actions by comparing front-panel selection and canvas pixels. Checks cover top bleed on a reshaped panel, left bleed after normalization, and undo. These are Studio checks, not a full differential comparison.

## CHARACTER BASE CSV and text exchange

A fresh browser exported the native 74-column CSV and multi-character TXT. Both resolved to the same two characters and the same 24 populated settings. The checked-in regression suite uses synthetic fixtures. Set EXCHANGE_DIR to a private directory with the two reference exports for the optional comparison. No example assets or native data files are published.

Reverse test used Studio to generate an independent fictional record with all 70 fields plus tags and favorite, then imported the CSV through the original paste preview and confirmed it. After reload and re-export, 70 of 70 values and all metadata except ID matched with a valid #123456 color. The receiving app assigns a new ID on creation. With a non-color string, that app discarded the color. Studio now warns before exporting this case. CSV can preserve base values, not images, cross-work links, variant histories, or native identifiers. Use workspace backups for those Studio records.

Additional checks in tests/exchange.cjs cover a color picker and lock, preserving fixed and blank settings, selected-only export, cancellation, per-person skip, custom fields, quoted and multiline content, and rollback after a simulated storage failure. Text import still needs more tests for ambiguous unindented multi-line text and user-defined labels.

## CHARACTER BASE v2 ZIP import into Studio

Collected public full and per-character exports in isolated local browser profiles. Imported an invented character with a distinct marker in each standard field, then backed up the reference app to determine the 70 field-key mappings. The native imageColors field contains a serialized array of named hex colors. Studio retains those entries in a palette. For each selected character the importer creates a new internal ID, disambiguates duplicate names, links the primary image as a reference and other character images as materials. Large images follow Studio compression rules. ZIP bounds are 80 MiB input, 100 MiB expanded data and 1000 entries.

Mac browser checks in tests/character-zip.cjs with private CHAR_ZIP_ROOT fixtures verified the actual full and single-person file chooser and preview, cancellation, same-name isolation, storage reload, 70 exact settings, tags, favorite, palette, and decoding two distinct primary images. Generated fixtures verify rejection of missing image data and the original Studio ZIP reader. No third-party content is included in the repository or deployed files.

Scope is base characters, not complete native backup restore. There is no native ZIP writer. Native works, relations, custom field definitions, unlinked assets, variants, world-specific values, histories, prompts and original identifiers are not transferred. Non-base entries are reported in aggregate before acceptance. Full Studio backups remain separate.

## Directed relationships and native work links

In an isolated CHARACTER BASE 1.21.0 browser profile, created a fictional work, two protagonist links and a one-way relationship. Set five distinct levels (1 through 5) and five distinct notes. Confirmed automatic membership on opening the work graph. The exported file stores levels as strings in like, trust, wary, respect, jealous, and notes in surface, honne, trigger, current, past.

The Mac character-zip test imports the native file through the UI and verifies work information, roles, membership, direction, all ten values, reverse relationship creation, edits, local history, isolation between copies and reload. Existing Studio projects receive only the selected people and their connections. Separate copies of works are opt-in. Native graph positions, world-specific relationships and native histories remain outside this transfer. Imported work copies do not synchronize. Native ZIP export and the other outstanding items remain open.

## Shared worlds and per-person design differences

Created a winter design and space world with separate readings on the same character in CHARACTER BASE 1.21.0. The public export uses character_variants, worlds, and character_settings with individual variantId or worldId values. The observed empty world_overrides store has no inferred mapping. A shared world name is visible across the workspace while individual changes are attached to the character. Previous local world records are retained. Empty inputs now inherit current base values. A design can store a generation prompt separately from notes.

Mac browser tests/character-zip.cjs exercised native import, separate readings, visibility across two works, editing a second character in the same world, persistence, and clearing the override. Legacy independent variant test also passed. World relationships, imported change history, and branch-specific image palettes still need separate coverage.

## Reference inspection and character records

Mac mini public-page methods, 2027-01-01 JST. See yujica/hermes-agent-ops docs/19-zigxng-zrawl-search-scrape.md, docs/2026-12-29-agent-browser-macmini.md and docs/2026-12-31-firecrawl-blood-fcb.md.

- firecrawl-local scrape gave no usable results for these three app roots (two unverifiable robots checks and one incomplete result).
- Zrawl auto --public-only --no-daemon gave an error view for CHARACTER BASE and partial initial text for MANGA MASTER BASE and MANGA BLOCKING.
- agent-browser isolated open and snapshot -i produced 40, 20 and 20 lines respectively, including structural nodes. These are not feature counts. Master and Blocking have guided entry screens. Blocking explicitly offers six practice topics and file exchange.
- Isolated Puppeteer with disposable data is used to test interactions and exported results. Public browser output cannot establish private server behavior.

CHARACTER BASE: native life_events with free text date, type, body and linked people now import using remapped IDs. Replayed an event with one related person and changed both its period and links through the UI. Imported character_history before and after values for variant and world settings. Restored a design reading without changing the base or shared world and reversed that restore. Mac tests/character-zip.cjs passed with the private exported fixtures. History for palette changes and event metadata outside the tested fields are not certified. Relationship history from the source app is separate.

## MANGA MASTER BASE backup import

Tested format 16 with a private unmodified backup from version 0.75.0. A native episode maps to a Studio chapter. A story candidate goes in the chapter plot list. Text, image names and final art are separate page versions. Official manuscript pointers take precedence over candidate flags. The observed final image was adopted without any final manuscript record. A manuscript reusing a proposal with identical text does not add an extra version. Chapter adoption events are recorded on the opening page.

Mac native file test verified cancellation, one added work, story adoption, three adopted page candidates, two distinct decodable images, four adoption records, page text and persistence. The importer adds works, leaves current selection alone and warns on unsupported stores. No public sample data is bundled. It is not a complete restore: source chapter groupings, character snapshots, ancillary stores, nonstandard metadata and other version formats are not certified. Separate single-work transfer, reverse and Blocking exchange remain open.

## Image name handoff to and from Studio

MANGA BLOCKING 1.50.1 exported a real mmb-name-return v1 JSON containing numbered pages with rendered PNG and drawing instructions. There are no editable joints or panel geometry in this handoff. Open Versions to import individual pages as image proposals without replacing official choices or editable panels. By default, out-of-range pages are excluded, with an option to extend. Export uses all editable boards of the active chapter, with Studio identified as the producing application.

On Mac, imported the native return into Studio and reloaded. Checked preservation of board and selections, distinct two-page rendering, duplicate number rejection, skip and explicit extension. In a separate isolated original MANGA MASTER BASE 0.75.0 profile, selected a two-page Studio JSON in the one-page sample episode. It offered the first page, excluded page 2 and confirmed one pending image proposal after import. No sample content is distributed. Different workflow still outstanding: the editable stick-figure draft file from Master to Blocking.

## Editable Blocking project, schema 2

Built a fictional two-character, three-panel draft with gaze, costume, POV, sound, dialogue and an eye close-up. Used a new MANGA MASTER BASE request and its inbox to convert the authored draft to a downloadable project. Opened it in the original MANGA BLOCKING 1.50.1 via the file chooser. Mac Studio test imports the exact same private file and checks reading order, identities and links, props, angles preset names, flipped facing, dialogue, camera and outfit before and after reload. Edited one outfit and saved. The original app loaded Studio's output and showed a page with both names, the camera, dialogue and sound effect. External verification does not cover pixel fidelity or every editable field.

Compatibility limits: conversion uses the Studio canvas, 9:16 on export, approximate joint lengths, panel margins, bubble tails, object depth and styles. Unrecognized polygons use bounding rectangles. Reference images, custom props and exact object locks are not part of this transfer. An independent parser also accepts the raw mmb-name-draft version 1 data with or without metadata. Compared the same two actors and three panels after the native conversion and the Studio conversion using the test fixture authored for this session. Confirmed matching scene roles, order, dialogue, costumes, gaze and camera on that input. Checked that all 54 named presets yield distinct rendered figures. This does not certify the anatomy or matching pose angles. Optional shot and style conversions are approximate; aspect, advanced lettering, object layer order and complete source metadata are not guaranteed. Studio ZIP is the lossless workspace format.

## Balloon and SFX coverage

Sent a new synthetic eleven-panel page through the Master inbox and converted it to an editable file. Mac browser imported, saved, reloaded and exported the result. For eleven balloons and five SFX entries, compared dialogue, outline kind, voice, offscreen, overflow, tail kind and SFX style. Rendered with identical geometry and no text for outline comparison, and the same string for each SFX. Eleven and five distinct PNG results, respectively. Changed voice, outline, offscreen and overflow in the UI and verified persistence. These are category and rendering checks. Exact original glyphs, linewidths, tail geometry and arbitrary overlaps are unverified.

## Guide selection and rendering

Original eleven-panel page with one reference offered 10 images in ChatGPT mode and 13 in Gemini mode (14 slots). These are UI settings. Original exports measured 1152x2048 full page and 1481x2048 first panel, opaque grayscale. Repeated in Studio using the same draft and a test reference. Tested selection counts, oversubscription guard and decoding two PNGs from a ZIP with instructions. Exact line rendering, reference ranking ties and arbitrary rotated objects remain unverified.

## Polygon and coordinate round trip

MANGA BLOCKING 1.50.1 exported an eleven-panel test project with a triangle and a concave pentagon. After Studio import, reload and export all vertices matched including y=263.5. Corrected an offset introduced by editor margins on imported pages. Mac checks cover concave hit testing, invalid intersections and midpoint insertion/removal. Original re-import and backup compared all panel points again. Linked edges remain limited to convex quadrilaterals. Different page ratios, clipped or out-of-page bounds and rotated layers require further checks.

## Mixed page sizes and chapter art ZIP

MANGA BLOCKING 1.50.1 created a three-page fixture (9:16 1000x1778, manuscript 1000x1414, 1:1 1000x1000). Imported and reloaded in Studio. Reopened Studio export in the original, saved backup, compared sizes, IDs of ratios and every frame coordinate. Chapter ZIP has nine PNGs matching the measured dimensions including four 2048x966, one 1450x2048 and one 2048x2004 detail. The 3% padding on each side is inferred from these measurements. The earlier 1481x2048 detail comparison used an older file. Remeasured at corrected 280x387 coordinates: 1514x2048. This supersedes the earlier detail size. Tests check dimensions, not identical pixels. Chapter selection covers up to 40 pages. Other styles, mixed bleed and out-of-bounds layers still need comparison.

## Independent locks

Tested a page with three figures, one part, a speech balloon and an SFX. Locked the first figure and each overlay, verified another figure remained editable, checked disabled editing controls, saved and reloaded. Checked editable JSON import and export, unlocking and undo. Re-imported into MANGA BLOCKING 1.50.1 and compared the lock flags of all six objects in its new backup. Studio additionally protects locked objects from direct deletion and attribute edits. Changes to the parent frame may still reposition the contents. Layer order and reassignment are separate comparisons.

## Figure proportions

Original MANGA BLOCKING: changed one figure from normal to 3 and 2 heads and back. On the pointing fixture, selection height 459.30 / 336.08 / 276.23 / 459.30, lower edge 705.16 throughout. Head circle radii 24 / 33.6 / 38.4 / 24. Verified reference backup and supplement, then imported a mixed page in Studio and re-exported it. Original backup after re-import preserved sd3, sd2, normal. Studio independently scales the skeleton and head with a foot anchor. Tested rendering differences, undo-safe original joints, lock, labels and anchor on Mac. Separate JS test exercised 6552 joint coordinate conversions. Absolute alignment at panel edges, exact glyphs and silhouettes are not verified.

## Page-wide object stacking

Original MANGA BLOCKING 1.50.1 kept panel membership unchanged when moving the first figure above the other five page objects. On an independently imported three-panel page, Studio preserved the page-wide order separately from membership. Tested four movement commands, an overlay move and undo, reload, and different overlapping figure/balloon renderings in the editor and guide. Studio export was loaded and backed up again in the original. The resulting six ranks relative to panel membership matched [1,4,5,2,3,0]. No pixel equality assertion. Unassigned objects, replacement images, legacy inline captions and overlapping frames with bleed require separate checks.

## Membership independent from placement

Original: three separate backups for automatic, fixed to left panel, and no panel. The unassigned figure remained in layerOrder with null panelId and panelFixed set. The fixed figure stayed at (779.56,483.663333...) regardless of membership. Studio retains physical placement while grouping the supplement and exporting membership separately. Tested all three backups, screen pixels before/after reassignment, changing the assigned panel of a balloon, undo without selecting a different figure, and native re-import/export of all three. Compared coordinates to six decimals, fixed status, panel membership and layer count. Studio uses the placement panel as automatic parent. Free dragging through gutters, movement of the physical panel itself and arbitrary off-page coordinates remain separate work.

## Cross-panel dragging

Dragged the pointing figure from upper right to upper left in MANGA BLOCKING 1.50.1. The automatic fixture moved membership, while the pinned fixture retained the right panel. Both ended at (236.738629,574.067176) at scale 1.500333. In Studio, pointer tests repeated the transfer, checked layer count, native and visual scale, undo, redo, reload, and speech balloon movement. Original reopened Studio pinned output, then exported the figure at (236.738658,574.067147), scale 1.500333, still pinned to the right panel. The six-unit coordinate tolerance accommodates rounding of pointer coordinates. Exact placement in gutters and outside the page, and all rotated and overlapping cases remain unverified.

## Zoom and overlapping selection

Inspected the six practice courses by stepping through the public guide (40 steps, not a completion test). Observed the original zoom using Ctrl+wheel, including clamping at 0.05 and 8 canvas units and resetting with the full-page control. Studio uses a viewport transform, pinch/pan, wheel, individual panel fit and long-press selection. Desktop and emulated 390px tests exercise wheel, reset, pinch, overlap selection and verify that view gestures leave page data unchanged. The existing layer commands remain independent. Testing on physical touch hardware and guided practice tracking remain outstanding.

## Part editing and attribution

Inspected the public part picker (14 kinds, named characters and unassigned) and placed a fist in the sample page, revealing kind, character and mirror controls. Changed the inspector to allow reassignment and kind changes after placement and include owner, position and mirroring in the text handoff. Separate front/side feet, grasp/fist, oblique face guides and the face icon. Chrome automation checks all 14 render to distinct pixels, lock state, assignment undo/redo, type, mirroring, reload, supplement and schema 2 exchange. 390px touch emulation repeated on local HTTP. Distinctness is not pixel parity. Course completion logic remains outstanding.

## Interactive exercise: parts

Observed the native one-frame practice session advance when placing a fist instead of the suggested open hand, then switching to an open hand instead of the suggested pointing hand. The Studio dashboard now creates a separate practice project, tracks placement, kind, enlargement, flip and attribution on a target part, counts skipped steps separately, and supports pausing, returning and resuming. Mac desktop and 390px emulated touch tests check five user actions, ignoring changes during pause, shrinking instead of enlarging, persistence after reload, completing with all steps skipped, and comparing the source project before/after. Other courses and the five-stage introduction are still separate open items.

## Direct resizing and native completion

Finished all five native part steps without skipping (fist, open hand, lower right corner drag, flip, character A). The last two choices of part and character differed from the suggested examples and still passed. Studio now shows four corner controls on unlocked selected parts, computes radial scaling relative to the center even when rotated, and credits enlargement on pointer release. Mac regression uses mouse drag; emulated 390px Chromium uses touch drag. Both check size, center and completion. These checks cover the part course only.

## Balloon exercise and independent tails

Completed native empty ellipse placement, dragging, tip movement, jagged outline, speaker and flip without skipping. Implemented separate six-step practice with two figures, optional dialogue, tail handle and independent tail type. Native absolute tail coordinates convert to center-relative offsets; horizontal flip mirrors the horizontal offset. Mouse and 390px touch tests exercise all six and verify a jagged balloon with a bubble tail after reload and schema 2 conversion. Textless guide export remains separate from editing. In an isolated browser, the original application opened the synthetic Studio project and re-exported an identical tail endpoint (248.900090424, 872.109063964), tail type bubbles, jagged shape, flip flag and speaker ID.

## Figure crop and composition

Inspected the native range picker and its SVG clipping planes. Captured eight native sample backups (long/full/knee/bust/face compositions and upper/bust/lower ranges). Some figure anchors fall outside the panel. Preserve those coordinates, named ranges and independent custom top/bottom planes. Apply clipping to visible art and hit testing. Added fit and crop controls, manual adjustment, undo and reload. Tests compare native round-trip data for all eight, examine pixels beyond each clipping plane, and exercise adjustments on desktop and emulated mobile. Studio custom top 1.31 and bottom 0.52, coordinates and scale survived re-export by the original site. The automatic fit calculation uses Studio skeleton proportions. No claim of identical placement across arbitrary poses or rotated/SD characters.

## Interactive figure practice

Completed the public figure course without skipping. Placed A, dragged and resized, chose the pointing pose, manipulated joints, flipped, selected bust and changed character to B. Studio now adds corner resizing for selected unlocked figures and a separate eight-step practice project with progress tracking. Tested actual mouse and simulated touch drags on the body, lower right corner and hand, pose selection, flip, bust, reassignment and reload. This does not establish equivalent joint kinematics or identical scaling anchors.

## Common exercise

Finished all six original common tasks in an isolated session without skipping. Zoomed, selected a figure, held the overlap and selected the rear figure, brought it to front, deleted the lower-panel balloon and restored it. Studio tracks those actions on a separate two-panel project. Desktop and 390px emulation exercise the selection dialog, confirm the targeted figure tops the layer stack and verify that undo restores the same balloon ID.

## Composition gallery

Created 36 pages per size in the original application and exported all three project backups. Derived frame metrics from the measured coordinates of the two endpoint ratios, with independent comparison to the manuscript pages. Tested 108 pages / 417 panel polygons (every vertex within 0.001 page units) with frame, overflow and background flags. Independent labels and previews. Confirmed add-page with a slanted layout, persistence, replacement and undo. Exact geometric checks are for new compositions at each size, not converting a populated page between ratios. Reduction followed by expansion checks original coordinates, sizes, assignment and identity for a figure, balloon and part. The original page exercise also completed all seven tasks including deletion and opening export.

## Page practice and undo

Native seven-step exercise completed without skipping. Studio tests add a templated page, change paper ratio, move to the previous page, duplicate it, move the copy, cancel deletion, confirm deletion, undo deletion and open the chapter guide. Assert page identity and order before and after immediate restoration and reload. The immediate undo remembers the last deleted page in the current browser session. Existing trash recovery is available separately.

## Panel exercises and edge coordinates

Completed all eight panel tasks without skipping in the public application, including high camera, top bleed and panel notes. Added the sixth Studio course, a visible camera label in edit mode only and panel scene text in the supplement. Derive editable panel points from actual drawn vertices after bleed. Tests reshape a two-tier layout, insert/delete a panel, focus, set camera, bleed and write a note, then verify exported top y=0 at both corners after reload, camera and supplemental text. Desktop and 390px emulated touch checks. This covers all 40 tasks across six courses, not the independent introduction or all user workflows.

## First storyboard lesson

Observed the separate five-stage public introduction. Used a new practice work, example title, four vertical frames, two-tier layout, same actor twice, close-up, raised hand, drag and undo, lower balloon, sample line, save three PNGs, copy text, then simulated app switch. Implemented these in a separate practice work with previous, pause and resume, individual, multiple or ZIP export, and an offline attachment and paste exercise. No AI request, no live clipboard read. Chromium desktop plus 390 px emulated touch test covers resuming on the lower panel and restoring completion. The three PNG files saved by Chromium in the mobile preview decoded at 1152 x 2048 and twice 2048 x 1881, matching the three public lesson output sizes. Clipboard write replaced by a test sink, verified all three names and the lower line. OS clipboard, physical Safari, visual identity and exact simulated post-copy sequence are unverified.

## Page gutter adjustment

Original page slider measured 0 to 100, step 1. At 40, simple layouts keep their outer margins while the inner gaps converge even if they originally differed. On four slanted layouts compared all 15 panel polygons with the public SVG points to two decimals for a direct input of 40. On the second slanted layout also compared ten separate right-arrow steps. Stage changes use edge normals and average multiple adjustments on the same edge. Regression checks include exact coordinates for the two-tier, mixed, grid and selected tilted panels, undo and actor position and scale through reload. Non-convex, locked and bleed panels are excluded. Arbitrary freehand layouts are unverified.

## Story lessons and round trip

Observed both MANGA MASTER BASE public five-stage walkthroughs, including target selection, two text candidates, mock share and file picker, JSON return before adoption, and simulated art attachment. Studio uses a separate project, the real draft and return readers, editable panels, and an original two-panel practice illustration. Desktop and 390px Chromium cover both paths, including back navigation, selecting a second text option, photo upload via a file chooser, a memo and source, board editing, returning across reload, explicit adoption, final image decode and unchanged origin. Clipboard is a test sink. No external AI call. The practice artwork is fixed and does not redraw from an edited board. The native operating system share sheet, exact tutorial UI and all exception branches are unverified.

## Line and paragraph adoption

MANGA MASTER BASE text page, public sample plus a synthetic alternative. Observed two selectors, unique lines, bulk selection, editable composition, paragraph insertion, official adoption and retained history (private traces compare42/traceg.log and traceh.log). In Studio versions use text or plot. Desktop and 390px Chromium tested text base swap, all and none, add one line at its shared anchors, cancel without mutation, replace a selection by a paragraph, edit, adopt, reload, retained source, partial marker and history pointer, empty draft disabled. 510 randomized pairs checked order, complete coverage and matched content including long scripts. Above two million matrix entries a bounded greedy alignment can differ in repeated passages. Exact placement for all ambiguous lines and native OS text selection remain unverified.

## Work consistency and episode handoffs

Public MANGA MASTER BASE observations in check43/test0, chap1, visual1 and finish2: work inspection, link navigation, separate text, storyboard and art requests, provider, exclusions, editable context, and image attachments. Studio Project inspects explicit episode labels, broken and duplicate adoption targets, cast and topic links, publication status and incomplete work separately. Version history builds the three episode requests. Tested duplicate full-width episode label, stale chapter link, repair from findings, clean rescan of link, official image with empty panels, full-work versus chapter scope, three output kinds, exclusions, provider, PNG signature plus exact Markdown in two ZIPs and reopening after reload on desktop and 390px Chromium. No transmission. Native OS sharing, external answers, all source categories and malformed data removed by pre-existing normalization are outside this check.

## Text review response and staged adoption

Observed the original public inbox by importing a synthetic response with the generated header. The original recognized one issue, exposed three skip reasons, and separately confirmed creation of a second official text version after acceptance (private check43/response, results, adopt0 and commit0..2). Studio matches the stored work, episode, kind and request, preserves the incoming body, and allows manual revision, undoing a choice, deferral, exclusions and batch confirmation. Desktop and 390px Chromium covered wrong work, stale baseline and overlap guards, three notes, duplicate text, revision, canceled confirmation, persisted choices, retained old text, applied revision and selective carry-over. The stale baseline guard uses page and adopted version IDs captured on new requests. Earlier requests lack that snapshot. Visual rework, third-party model behavior and alternate response syntax are not certified by this test.

## Storyboard and finished-art review targets

Observed MANGA MASTER BASE seven-field replies for imagecheck and artcheck. The public app offers manual completion for BLOCKING and artwork, and a separate prompt revision for image storyboard text (check43/imgresults, promptcommit0..2 and artcommit0). Studio separates text, image direction, physical board and art corrections. Desktop and 390px Chromium tested simultaneous adoption across both text sources on a page, exact preservation of the previous image, manual-only decisions and reload. A local test rejected stale image targets without changing either source. Existing requests made before target snapshots lack the stale ID check. This does not regenerate images or establish equivalence for alternate source wording.

## Character clipboard handoff

Observed CHARACTER BASE clipboard v1 (format 2) with two sample people and 24 values. Dossier accepts the framed text via the existing preview and non-overwriting import. The all and single controls export the active work, cast roles, built-in settings, world and variant records without images or custom fields. Original MANGA MASTER BASE listed both synthetic characters and the work. Original MANGA BLOCKING registered the single synthetic character as B with the supplied hairstyle (char46/accepted captures). Desktop and 390px Chromium verify original input, cancellation, reload, one-person isolation, locked field and same-name handling. Isolated clipboard substitute, no real OS clipboard read. All means the active work. Full multi-work archives and exact recipient display of every field, role, palette and variant remain unverified.

## Configurable character dossiers

Captured 28 live CHARACTER BASE combinations (seven purposes, unspecified recipient or three AI profiles) and inspected its generated ZIP. Studio offers 13 section switches, opt-in draft labels, optional work and preamble, per-person variants, a world selector, scoped prompt and image choices, and arbitrary cast subsets. Tests compare the selected sections in order to char46/matrix.json for all 28 cases. Desktop and 390px Chromium also exercise three formats, simultaneous world and variant, draft filtering, ZIP extraction and image path resolution, duplicate names and prompt exclusion after changing the selection. The default uses illustration for the current cast. ZIP image bytes come from the Studio workspace, which may already have resized images. The new instructions are independently written. Matching these settings does not prove every combination of custom values, conflicting branch settings, or downstream AI results.

## Finished work records

Observed CHARACTER BASE asset library outputs, creation, attachment picker and return to listing (char46/works48b, wd1..4). Studio stores output entries in the active project, including type, publication state, related work, cast, creation date, public URL, notes and file copies. Desktop and 360/390/430px Chromium tested creation, filtering by cast/type/state, related work search, persisted files, cover order, unlink without deleting source, trash and restore with two decoded text attachments. Marking a record public does not publish a file. Current limits: 300 entries per project, 100 attachments per entry, 20 MiB per file, 48 MB total raw attachments per entry subject to local storage availability. Original archive exchange and real device downloads are unverified.

## Material details and multiple character links

Observed CHARACTER BASE details and asset links in char46/asset49 and asset49b. Studio now supports tags, favorites, custom categories, related prompts, linked characters and per-person official flags on stored images. Dossier selection reads links and includes the official flag in JSON. Regression checks exercise zoom, favorite, custom category, tags, search after typing, prompt links, free assets, two cast links, separate official state and detachment after reload. The first mobile test exposed a blur redraw dropping taps, fixed by using input only. Native ZIP import reads favorite and official flags, but matching shared identity across imported owners is unverified. Reference images still belong to their original profile for avatar use. Zoom shows stored pixels, which can be resized on upload.

## Prompt list and multiple cast members

CHARACTER BASE char46/pr50 and pr50b show 11 purposes, cast and rating filters, three sorting modes and character selection. Studio stores multiple character IDs, reads legacy single-person records and uses linked members for dossier selection. Desktop and 390px touch regression covers overlapping cast, search across AI and body, minimum rating, update/rating/title ordering, unlink and persistence. Detailed prompt editing, native ZIP exchange and clipboard across devices remain separate checks.

## Prompt checkpoints and results

Observed CHARACTER BASE char46/ver51, ver51c through ver51f. Save body with optional note, edit, open saved versions, confirm return to v1. The editor then shows v3 and retains the overwritten body as v2. Studio uses an explicit confirm dialog for edits including checkpoint and attachment drafts. Tests cover a saved version, paired image files, model search, duplication, text restore with backup of the overwritten revision, and independent removal of one result after reload. Limit 100 saved bodies and 30 combined images per prompt. Native file import, auto-save while editing, OS clipboard behavior and original duplication semantics are not certified.

## Prompt duplication and material selection

Observed CHARACTER BASE char46/dup52, pics52, pics52d. Duplicating a restored prompt starts at version 1. Two existing pictures selected sequentially appeared as separate removable references. Studio offers copies with or without revision history, retains the AI and model fields, and accepts material selections in both reference and output groups. Desktop and mobile tests cover filtering by category, two references, a result, clean copy, preservation of source history and reload. Studio stores image copies; cross-library synchronization after changing the source remains unverified.

## Cast list and recent items

Inspected CHARACTER BASE home53 and cast53b for recent settings, images, people, four sorting modes, tags, favorites and card/list layouts. Studio handles the active project. Desktop and 390px touch tests combine tag, favorite and multi-term search, verify each order, switch layout, edit a role, reload and open a recent image and the correct person's history. Updated order uses tracked profile edits and setting history timestamps. Registration order uses current array order. Legacy images without timestamps sort behind dated ones. Recent settings represent recorded history, not every keystroke. Cross-project recent items and precise ordering of imported data are not verified.

## CHARACTER BASE prompt import

Two real format 2 backups, char46/export54d and export54e, were created in isolated sessions with a synthetic prompt and sample characters. Confirmed roles ref and result. Added explicit prompt choice in the character ZIP preview. Import applies to the active project, preserves service, model, note, titles, versions and pictures, and remaps links to selected people. Desktop and mobile tests cover two reference images and a separate result image, cancellation, simulated write failure with state comparison, skipping one person, opt-out and reload. Pictures are copied as part of the prompt even if a subject was skipped. Unsupported variant links count as warnings. Import limits remain 100 versions and 30 images per prompt. Full round-trip native backup export is unverified.

## CHARACTER BASE finished works import

Captured char46/out55, cover55 and export55b: two images selected, second designated cover, one cast member, date, memo and URL. Studio imports contents into the current project and puts the saved cover first. Real ZIP regression checks compare the complete cover bytes to the original and exercise opt-out, rollback, linked cast, type, date, status, URL and reload. Limits: 100 files per entry, 20 MiB each and about 48 MB combined per entry. Non-image file types, deleted material and cross-work mapping are not certified.

## Shared image identity on CHARACTER BASE import

Observed share56 and export56 with two profile images, three links, one favorite and an official flag applying to one character. Grouped by native asset ID within each import and destination only. Studio retains profile pixels and a single shared library record for the shared image. Verified import and reload, two displayed items, two distinct profiles, favorite, official status, unlinking one without losing the other and importing the second character separately. The prompt archive fixture also checks reverse links on imported materials. Individual character ZIP exports do not carry the whole project library.

## Unassigned materials and document files

CHARACTER BASE loose57, loose57b and export57: added a PNG and a TXT together and filtered for unassigned assets. The file picker also lists PDF, ZIP, PSD and CLIP. Studio can import standalone material from the archive even when no cast members are chosen, and can add local files directly. Tests exercise real TXT contents after reload, PNG data, file favorite and direct TXT upload, on desktop and touch. Binary preservation was separately exercised with synthetic bytes for all five document extensions, not actual application parsing. Document previews are file labels only. Size limit 20 MiB per file.

## Outbound one-person exchange

Studio-produced fixture58.zip imported via CHARACTER BASE's additive restore in a fresh context containing only demo records. After reload the new profile showed favorite, tag, lock, image, winter variant, life event and work. Re-export from original to char46/export58 matched all three setting rows, variant, life event, tag, asset and cast membership apart from ignored timestamps/sample flags. The original 185000 image bytes matched exactly. Regression checks use the download button, verify a second character is excluded, and re-import the generated archive. For this single-character export standard fields, related materials, current work, supported history, variant, world and timeline entries are eligible. Custom fields, other characters, cross-character links, prompts and outputs require a separate backup. Not every combination is certified.

## Outbound project cast exchange

Exported a synthetic project via the 390px touch download button and tested the ZIP in a new CHARACTER BASE context using additive restore (test59). Reloaded and exported again from the original site (char46/export59). Matched two characters, one work, two cast roles, one relationship, one relation map, one prompt with saved body history, one output, a shared asset and four links, by ID and all supplied fields excluding timestamps and sample flags. The 185000-byte PNG was identical. Desktop and mobile regression check download and local parse. Scope is character data of one project. This excludes page and script data, custom fields, relationship edit history, diagram positions and some file types. Generated IDs on repeat exports and merges of independently edited versions are not certified.

## Outbound Master Base manuscript exchange

Generated the format 16 ZIP through the 390px UI, restored using the additive action on MANGA MASTER BASE 0.75.0, reloaded and checked the work and episode screens (real60b). One final page, one unfinished page, one adopted story. Re-exported through Save file (real60c). Matched all submitted fields by ID in one work, one episode, three official manuscripts, six candidates and five adoption records, except image references which were checked by bytes instead (two 185000-byte PNGs). Desktop and mobile regression check local readback of replacement, history and unadopted dialogue. Current official versions only. Noncore records, board geometry, removed candidates and withdrawal events excluded. Historical manuscript numbering, pending candidate editing, repeated merge, other source statuses, and iOS hardware remain unverified.

## Story continuity and chronology

Created records through the public Master Base 0.75.0 UI (save61, more61b). Tested the four statuses, separate planting and resolution links, optional pages, time labels and episode lists in format 16. Added local editing, filters, multiple cast selections, chapter references and event reordering. Restored the 390px Studio ZIP in a fresh original context (round61), observed episode 1 p2 to episode 2 p1 and the two-episode event first. Re-exported and matched submitted fields for both threads and both events. Imported three original ZIPs through the touch UI and checked the newly added works after reload (reverse61b). Desktop and mobile regression cover filters, ordering and local roundtrip. Cast associations are local only. Custom statuses and thread dates do not transfer. Pages are numeric positions. Removed episode handling, warning coverage and interactions with native characters still need comparison.

## Scoped production rules

Created all four purposes and a shared rule on Master Base 0.75.0 (save62). Added project and shared rule editors with per-rule switches, request-purpose filtering, and image prompt selection. Preserved legacy common text. The format 16 writer exports only current work rules. Restored three project rules in the original, observed disabled text rule and both enabled purposes, re-exported and compared supplied fields by ID (round62). The ZIP store order changed. Sort by creation timestamp on import and test reversed records. Reimported both original archives in fresh Studio with reload (reverse62b). Incoming global rules are deliberately copied into imported works only, so unrelated projects stay unchanged. Checks cover generated request bodies and purpose filtering, not equivalence of complete original AI handoff documents or responses. Common-rule synchronization across imported projects is not included.

## Chapters and episode summaries

Used the original Master Base 0.75.0 chapter manager and episode settings to add and assign a chapter, synopsis and climax flag (save63). The Studio project view now supports creating, renaming, reordering and deleting chapters without deleting episodes, assigning episodes, editing synopsis and climax, navigating and previewing adopted art. Restored a two-chapter archive on the original (round63) and observed the correct summary and climax. Re-export matched submitted fields by ID. Reimported both archives and verified chapter order and episode association after reload (reverse63). Tests include chapter removal preserving dialogue and two images. The original picture view takes a separate representative image per episode, still outstanding. Episode numbering and out-of-sequence changes are not certified.

## Dedicated episode image

Observed separate flowImage on Master Base 0.75.0 after uploading a synthetic PNG in picture mode (pics64d). Original produced JPEG. Round64 restored the Studio PNG into the original, showed 1/1 and 720x1024. Re-export matched the 185000-byte picture and both candidate images. Reverse64 loaded the original JPEG and re-exported PNG independently in Studio with reload, preserving both page images. Browser checks include upload, replacement, reload, ZIP, removal and retaining adopted art. Studio falls back to labeled page previews when no picture is configured. The original enlarged view opens a linked episode and allows replacement and removal (zoom65). Added both picture and text entry points, story opening when no synopsis is set, enlarged view, zoom, navigation and image actions. Initial desktop suite inherited picture mode from the previous test. Switch only when needed and rerun the entire suite. Dedicated JPEG compression quality, iOS hardware and device-specific sharing are not certified.

## Opt-in Master Base cast exchange

Created an original local character, portrait and separate work and episode roles on Master Base 0.75.0 (own66c). Studio adds a per-episode cast and role editor. Default manuscript exports omit people. Explicit inclusion writes name, work role, appearance, background as memo, first reference image, episode roles and links from threads and timeline. On the original the restored cast appeared under the work and the thread (round66). Re-export matched ownChars and two charRefs by ID and supplied fields including both roles and all 185000 image bytes. Reimported both the original JPEG and returned PNG archives into Studio (reverse66), checked the two roles against the same local person and thread membership on the latter after reload. Scope is locally created characters referenced by a work. Unlinked profiles, external character snapshots, world/variant references, link notes, AI permissions and other reference images are not transferred here.

## Episode number and page settings

Master Base 0.75.0 UI (num67b, matrix67, dup67) blocked removal of a page with an unadopted draft and allowed removing a blank trailing page. Verified zero and eight as episode numbers, rejection of fractional and duplicate numbers, maximum 200 pages for new episodes. Studio now edits numbering, title and page count from project view. Protects nonblank pages and linked continuity records. Existing longer Studio episodes keep their current limit. Generated default title repeated the number in the original UI on first import. Omit this title for exchange and reconstruct it from the number on import. Verified 0 and 8 displayed correctly on the original after fix and matched both episodes, manuscripts, candidates and images on re-export (round67b). Mobile and desktop tests check protected reduction, reload, zero, gaps and duplicate guard. Old title-based numbering and legacy add routes are not fully audited.

## Master Base character snapshot exchange

Loaded synthetic Character Base individual ZIP through the second file picker in Master Base settings (link68). Original backup contained a charSnapshots record with standard fields, work, variant and locked age. It did not appear as a project cast member even after reload. Studio now has separate, explicit actions for saving an image-free snapshot and importing selected people from a snapshot into the current project without replacing existing characters. Original restored and re-exported the Studio format 16 file with its snapshot fields unchanged (round68). Both original and returned snapshots were then loaded into Studio and checked for locked age, variant outfit and world count after reload (reverse68). Regression includes same-name isolation. This is a copy, not live sync. Combining variant and world overrides, automatic reference relinking, and custom field labels remain unverified.


## Work shelf and project design
Original project settings fixture export69 established longPlan, drawingGuide and cover image fields. Studio reads legacy structure and writes longPlan. New home shelf offers list and cover views with project navigation. Verified Studio archive in original settings (round69), downloaded backup with byte-identical cover and matching work fields. Imported both original and returned archives into Studio after reload (reverse69). Touch test checks shelf and cover removal. Drawing guide use in final handoff is tracked separately.



## Final drawing handoff and reference exchange
Original final-art panel (draw70, out70, ref70b) combines selected image prompt, finish and style instructions, numbered script and layout reminder. The clipboard in the isolated probe was stubbed. Original backup exposed artColor, artColorPages and pageRefs. Implemented independent wording, opt-out controls, page reference notes, work guide fallback, combined text, file sharing and ZIP. Studio fixture round70 opened in original with per-page monochrome on color project and reference note. Original backup preserved all three 185000-byte images. Both original export and returned file reopened with expected overrides and reference data after reload (reverse70). Drawing ZIP checked separately for text and two images. Item exclusions are local to Studio. Real device share targets and original assistant behavior remain unverified.




## Targeted production briefs
Original new71, assemble71 and build71b showed work/episode/page validation, destination, selectable sources, versioned header and manual editing. Save71 identified the separate requests store. Studio now targets another project without changing active work, restricts primary source material to adopted versions and defaults memory off. Legacy current-board request remains separate. Reproduced reload before deferred write and changed confirmation to await flush. Stage71b checks exclusions, manual edits after model selection, immediate reload and launch of existing text consistency review. Multi71 checks target and history isolation across two works. Per-purpose original wording and panel presets, native request history transfer, assistant and response intake are not certified equivalent.





## Production request text exchange
Using save71 and save72 in the original settings showed a draft instruction, and separate editedText and sentText with status sent after clipboard write. Clipboard was simulated, no external AI contacted. Added optional export for supported ordinary briefs, off by default. Copy from history records the latest successful copy separately from edits. Original listed the Studio item under the expected episode, page, type and AI (round72). Returned file retained first copied text and distinct second revision, also verified after Studio import and reload (reverse72). Full original history with per-source toggles, refVersions and reply linkage not transferred. Instructions without full text remain marked as such. Review requests stay Studio-local.






## Reply routing from production history
Pasted plain synthetic text directly into original (paste73) and two blocks marked pages 1 and 2 (paste73b). Original export73 showed both candidate texts in consideration on page 1 with declared source Gemini, and two filed source records. Studio verifies request/work/episode/type and page range, previews destinations, warns on changed bases and supports either matching this behavior (direct73) or splitting by explicit page (stage73). Wrong work, duplicate submission, plain input, original adoption and reload were exercised. Stores a combined inbox record. Direct registration covers story, text and image prompt, not arbitrary AI schemas. Native source IDs, per-block decision extraction, external clipboard reading and migrated request header reconciliation remain outside this test. Full regression ran on a separate copy; app and test files matched byte-for-byte before release.

## Library lookup and organization
Original in74, doc74 and org74: cross-work filters, multiword kana matching, unassigned materials, automatic title, author, notes, sort state and return to inbox. Studio now pages through all results, includes chapter plots when narrowing by work and supports a separate unassigned collection. Verified 203 matches, kana equivalence, plot visibility, automatic first-line title, sort, reload and transfer to selected inbox. Incoming files target the selected collection and reject oversized batches before adding partial data. Native sources store, classification metadata and cross-work origin restoration remain separate follow-ups.
Desktop regression reproduced a second click landing on #projectSelect after the first 50 results. Scroll-margin now applies to the results container on desktop and mobile. Tested 203 matches to the last page at both widths. Files test checked atomic rejection and a pair of valid files after reload.

## Reference transfer
In original backups export74 and export75 reference records are archived sources. Added separate unchecked work and loose scopes, optional import of loose material, and import of linked filed source records. Original opened Studio's two records with one organized and one loose, preserving memo and work (round75). Returned archive and original exports including two filed responses reloaded in Studio (reverse75). All four combinations verified. Unfiled sources, outbound filed answer links, file provenance and unsupported metadata remain unverified.


## Multi-answer inbox
Original pending76a: selected ChatGPT and pasted a two-block reply addressed by title and episode number. Two pending items with distinct Claude/Gemini sources and one combined action appeared (export76). Studio splits supported headers, keeps raw text on each pending record, proposes destinations for unambiguous work/episode and previews bulk or single registration. Duplicate, stale and invalid targets excluded from bulk. Explicit manual plot routing now uses the chapter plot. Mobile reproduction: long destination button expanded 390px viewport to 405px and touches landed on the dialog form. Added wrapping, cancellation and layout checks. Tested two valid blocks plus page 99 unresolved and reload with adopted text unchanged. Native pending backup transfer, clipboard auto-read, extracts of decisions and exact parser compatibility remain open.



## Offline cold start
In separate Chromium profiles all three originals exposed an active service worker, manifest and usable control tree after offline reload. Studio previously returned a blank page. Added a studio-scoped worker, standalone manifest and two original app icons. Only the root shell and 10 versioned static assets are cached. Work remains in local storage/IndexedDB. First synthetic offline reopen failed for #settings due to fragment comparison. After normalization the server-disconnect test passed with a new tab, persisted project, version switch and rejection of a mismatched update while retaining the working build. Scope excludes WordPress. Browser storage eviction, actual iOS Home Screen install and OS share targets remain unverified.

## Character and material tags
In CHARACTER BASE on a 390px viewport, inspected tag counts, jump to the filtered character list, rename and removal confirmation covering characters and materials. The original destructive step was not submitted. Studio adds a per-work tag manager, exact filter navigation including material-only tags, confirmed merges and detachment. Isolated Chromium tests cover merged duplicate tags, cancellation, reload, retained image data and an identically named tag in another work. This does not certify the original's handling of every collision.

## Category management and asset integrity
CHARACTER BASE exposed removal for 16 default categories and kept Other fixed. Its confirmation states assets retain their previous label. The original sample inspection reported no issues and described checks for missing links and thumbnails. Studio hides standard or custom labels from new entries, retains old labels for editing and filtering, and can restore standard choices. The active work scan checks person, official, prompt and shared asset references and decodes embedded images (Studio does not store separate thumbnails). Inspection is read-only. Link removal requires opt-in and confirmation. Unreadable images are reported and kept. Chromium tests include cancellation, reload, filtering, restoring a default, removing a custom choice, three dangling fields, a valid person and an unreadable image. Original repair on a damaged backup remains unverified.

## Unfiled and filed answers in MASTER backups
Imported a v16 backup from MANGA MASTER BASE with two pending and two filed sources. Even with a same-name work already present, Studio routed both answers to the newly imported episode after reload. Export excludes inbox text by default. Opted in, reopened the exported ZIP in a fresh MANGA MASTER BASE profile and observed two registered entries and two bulk-ready entries (Claude p1, Gemini p2, textname). Preserved raw text. Re-import into Studio also passed. Unresolvable destinations require manual filing. No claim for unassigned sources, historical version conflicts or full decision metadata.

## Inbox reading and recovery
Original clipboard simulation added a pending source in one tap. A separate view showed the complete text. Studio reads clipboard text only on a user action, falls back to paste when denied, shows escaped text, and can trash and restore individual records. Manual filing retains the selected kind. A 390px tap landed on a transient status message, so noninteractive notifications now pass pointer events through. Tested synthetic clipboard permission failure, cancellation, long text with symbols, trash and restoration after reload. Immediate reload exposed a debounce race. Trash/restore now flush before rendering and roll back failed writes. The native import regression now targets the newly appended work, as an earlier fixture contained the same lines.

## Shelf actions by work
MANGA BLOCKING 1.50.1 offered drawing export, backup, rename and removal in the sample work menu at 390px. Studio exposes those actions next to each work. Backup here uses the Studio project JSON. For drawing export select an episode and then page/panel/reference images. Tested two same-name works, verified selected download ID, renamed one independently, selected chapter two and checked the picker, cancelled removal and restored the selected work from trash. Tested shelf at 320, 390 and 1280px in Chromium. A separate 320px test exposed a settings overflow (376px) and a missed file chooser. A scoped wrapping fix and a repeat chooser check followed the main regression. This does not establish iOS Safari parity.

## Preserving shared media when a character disappears
In CHARACTER BASE 1.21, linked a sample image to a second character, changed its name, then inspected the exported data.json. One renamed asset retained two distinct character links with different official flags. Studio previously grouped native shared references but local reference metadata could remain on a single owner. Before deleting a character or removing an individual reference, keep media linked to other characters or prompts in the project's asset collection. Do not merge different images on the basis of matching bytes. If capacity is insufficient, leave the original intact. Tested cancel, owner deletion, reload, surviving second link, restoration, native export with one image and two independent flags, and detaching a second same-byte reference. This does not certify the original's trash behavior or propagation of later edits to copied prompt images.

## Small screens
A route sweep identified 331px content at a 320px viewport on the request page. The two request actions now stack at 480px and below. tests/viewport.cjs checks both dialogs and all sixteen top-level routes at 320, 375, 390, 430, 768, 1024, and 1280px. The checks detect blank views and document overflow, not every nested control or real device behavior. The layout-only follow-up ran with offline, Mac and v2 smoke tests.

## Prompt picture identity across the material library
A prompt created in CHARACTER BASE 1.21 used two existing images. Renaming a reference left the prompt and character linked to the same renamed asset in the original ZIP. Studio now tracks a selected material by local ID, maps native IDs during import, and retains separate reference and result roles. The material editor can show, update and detach those roles. Tests use two identical images with different names, select the second, rename it, assign both roles, reload, export, import into a fresh work, check distinct local IDs and detach without losing the library entries. Earlier copies without identity still have ambiguous provenance. Reopened test85.zip in a clean CHARACTER BASE profile and exported it there. Its backup linked both ref and result to 月明かり. The otherwise identical 空一 retained only its character link.

## Numbered page text manuscripts
MMB 0.75.0, export86 and restored86. Hand editing a page created no. 2. Restoring no. 1 created no. 3 with restoredFromNo 1. The source proposal and adoption count were unchanged. Studio stores numbered text snapshots separately from adoption events, compares the changed span, and can edit or restore into a new official version. Regression imports restored86, cancels once, restores no. 2, edits no. 4, reloads and reads the exported backup. On the original site reverse86 displayed all five editions and two adoption events. Its own backup retained both restore links, one source proposal and the official pointer to no. 5. Legacy adoption data can reconstruct only surviving proposals. Chapter-level and image histories and direction insertion are separate checks.

## Panel direction editor in official text
MMB 0.75.0, direct87, pick87 and add87. Selecting a new shot or bubble replaces the first choice. Frame options combine. Voice and body size are independent. The editor writes a slash-separated direction line and a separate sound line at the end of the active panel. Reopening recovers free text and sounds. Compared the resulting string for the first panel, then edited the second panel separately and verified both after reload at 390px. This covers the text editor only. Transfer of those instructions into placed board objects and other heading formats remain separate tests.

## Official page to blocking draft
MMB brief88b had an optional 48-item layout guide, adopted text, story, a model-specific header and a structured output specification. Studio now offers a direct brief with an original checklist and mmb-name-draft field mappings. It can also lay out a first pass locally and open a separate work or save a native editable project. The local conversion uses literal headings, speaker labels, direction tokens and sound lines. It does not infer unmarked dialogue or stage arbitrary prose. Tested two panels, character, voice, background and border settings, two sound words, numbered sound cleanup, brief and cancel. The original MANGA BLOCKING 1.50.1 opened the generated local88 project and displayed high and low camera labels, the dialogue and two sounds.

## Episode story revisions
Original MMB 0.75.0 storyEdit89 stored three numbered manuscripts for a story after editing and restoring the first version. The episode points to story|story and each page remains independent. Studio now separates chapter revisions from page text snapshots. The regression opens that archive, compares and restores version 2, edits the result and checks a reload and native export. The original site reopened test89.zip in reverse89, displayed all five versions, the two restore sources, one adoption and version 5 as current. The unchanged page still reads 新稿.
Additional blocking check for local88 using MANGA BLOCKING 1.50.1 export mbConfirm88: the character name, three-head proportions, dotted small voice, dialogue, two cameras, focus background, absent frame and both SFX survived. The original assigns SFX numbers by placement. A face shot was not independently confirmed in that guide.
