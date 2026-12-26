# Studio, plans and printing

## Pick an entry

Open [studio.html](../assets/studio.html) directly in a modern browser. It contains the complete desk and fictional examples. No package install or server is needed for the desk. The built-in scene buttons select examples until the user starts editing. After that, they change paper without replacing words or photos. **Write mine / 开始写信** starts clean. Add up to four photos to the reverse. Turn the sheet over to inspect it.

Use **Auto layout / 智能排版** to preview a long typed letter. Compare the selected source range on the left with each proposed leaf on the right. The desk checks the concatenated strings before offering Apply. Keep the current design, cycle the three built-in papers or use the consecutive prepared empty fronts after the current page. Existing back photos stay with those sheets. New backs begin empty. Undo restores the state before the last layout, automatic area selection or batch pattern change.

Use **Split / 拆页** on an overflowing sheet to move the remainder to a new page. Otherwise place the cursor at a suitable boundary first. It keeps the paper and highlight settings. Give the new leaf its own back photos. **Save draft / 存草稿** downloads a private JSON with embedded images, scan and text. Reopen it with **Open / 打开**. The desk has no server, account or autosave.

For a new design, **Get an art prompt for this layout / 按本页留白生成绘图提示词** generates a local geometry-aware prompt in either language. It excludes letter content and photos. It does not call an image API. Keep the proposed writing area when importing the resulting artwork and inspect the actual fit.

## Patterns and emphasis

Use **Paper patterns / 信纸纹底**. Match a scene automatically or choose sails and shells, paws and yarn, citrus and leaves, love notes, dots, rules, a grid or plain paper. The pattern sits under the ink. Blank fronts keep the design. The back repeats the drawn motifs more faintly, with no writing grid. Set opacity to zero for no pattern. Adjust spacing and vary the placement per sheet.

**Color key phrases / 重点标色** uses a small bilingual vocabulary for greetings and pet names (pink), affection (red), remembered moments (teal) and dates (amber). It cannot reliably interpret context, names, negation or irony. Explicit warm and accent phrases override automatic matches on typed pages. For scans, use the ink tool in **Inspect original & result / 对照原稿和处理结果** to draw a tint rectangle or erase a mark. Compare uncertain areas at high zoom.

## From scans to a proof

Open **Import scans / PDF** and select an unlocked scan PDF or a series of JPEG, PNG or WebP files in reading order. For a rehearsal choose **Try a sample** to generate a ruled, fictional page with system fonts. Results depend on fonts and paper. The desk runs offline with recent browser support for gzip streams, local modules and WebAssembly SIMD. Start with desktop Chrome or Edge for large jobs.

1. The desk finds rows and regular horizontal guides from the scan itself. The proof shows selected rows in teal. The source is unchanged. The margin control trims only pages with a detected top and bottom frame. Disable it when notes or a date are outside that frame.
2. **Decide per scan** keeps sparse or unusually shaped content together, otherwise it reflows complete rows. **Reflow by line** forces row grouping. **Keep page intact** keeps one scan per sheet. To keep the whole original, also disable double-rule trimming and rule fading, then use original color. Tilted phone photos, mixed columns, ornate stationery and vertical text usually need a straightened image or manual crops.
3. Enter a target number of sheets for line mode when the design calls for it. If this matches the number of source pages, each stays on its own leaf even when line heights vary. Review the last line of each leaf and the signature. Look for cropped dots and strokes that touch the rules. Very faint ink and ink identical to a printed rule can be inseparable. Use original color or an intact scan when in doubt.
4. The full studio optionally runs a local recognition model on the rows to suggest color locations. Low-confidence matches can be skipped. Recognition never rewrites the scan. Only the resulting tint boxes and image strips go into an ink draft. Neither the model's guesses nor a searchable transcript are inserted into the PDF. The Lite studio skips the model, with manual scan tinting still available.
5. The proof is temporary until Apply. Importing into an occupied private sheet inserts after it. A draft retains the image strips used to build a page. Keep the original scans separately in case you need to restore margins or change the row boundaries later.

## Prepare local material when useful

The commands below run from the installed skill folder. Python 3.10+ is used for scripts only. Supply paths to a private working directory outside the public repository. Use a new output directory for each revision.

```sh
python -m pip install Pillow
python scripts/prepare.py album /private/job/photos /private/job/contact
python -m pip install pypdfium2
python scripts/prepare.py scan /private/job/scan.pdf /private/job/ink
```

For HEIC indexing, also install `pillow-heif`. The album command builds numbered contact sheets and an index with relative paths and skipped items. It does not copy originals. Convert chosen HEIC or HEIF pictures to oriented JPEGs locally before use. The plan and studio accept JPEG, PNG and WebP.

The scan command preserves a raster of each page. Optional `--dpi 300 --crop 0.06 0.08 0.88 0.84` uses left, top, width, height fractions on every page. Verify crop bounds individually if the scans vary. For a long manuscript, make lossless, non-overlapping crops in the original reading order. Preserve punctuation and signatures. Dividing and reconnecting handwriting at arbitrary characters requires manual review. The helpers do not transcribe or invent strokes.

## Create a reproducible project

A plan is a UTF-8 JSON file referring to local pictures. The path for each file must be relative to the plan directory and remain inside it. A plan is distinct from a saved browser draft. Minimal examples can use the included fictional assets.

```json
{
  "version": 1,
  "lang": "en",
  "pages": [
    {
      "theme": "sea",
      "text": "Dear June,\n\nI saw the tram coming.\nI wanted to miss it.",
      "photos": ["@sea-photo"],
      "accents": "June",
      "roses": "I wanted to miss it."
    }
  ]
}
```

| Page field | Meaning |
|---|---|
| `theme` | Palette and default illustrated paper. Choose `sea`, `box`, or `orange`. |
| `paper` | A flat A5 artwork path. Omit for the theme paper or set to `null` for plain ivory. Use a near-A5 portrait image, as the artwork fills the full sheet. |
| `photos` | Array of zero to four back image paths. Empty leaves only the paper. Frames fit the whole photo. The special tokens `@sea-photo`, `@box-photo`, `@orange-photo` refer to fiction. |
| `text` | Exact visible words with embedded line breaks. Omit for blank or scanned fronts. |
| `font`, `size` | Choose `script`, `classic`, or `modern`. Maximum em in mm, 3.3 to 8.3. Installed fonts vary. This is typesetting, not real handwriting. |
| `roses`, `accents` | Literal, case-sensitive phrases separated by a vertical bar. The first uses a warm color, the second the page palette. Warm wins on overlap. |
| `zone` | Writing area, one of `sea`, `box`, `orange`, or `full`. Defaults to the theme. |
| `rect` | Optional custom area in mm, `[left,top,width,height]` from top left. Overrides zone for both sides. The frame may extend beyond the area. Leave room. |
| `pattern` | `auto` (default), `sea`, `box`, `orange`, `post`, `dots`, `rules`, `grid`, `off`, `custom`. |
| `stamp` | A small local JPEG, PNG or WebP for a custom repeating motif. Use a white or transparent background. Supplying a stamp without a pattern selects `custom`. |
| `opacity`, `density` | Percent. Opacity 0–35 (default 14), density 60–150 (default 100). |
| `variant` | Integer 0–999999. Changes decorative placements for the same design. |
| `smart` | Boolean, default true. Suggest colors for common phrases. Manual typed highlights remain active when disabled. |
| `autoFlow` | Boolean, default false. Find a clear rectangular area and paginate this typed entry on load. Use `rect` to fix the area. Continuation leaves keep the paper, with empty photo backs. |
| `scan` | One cropped handwriting image in place of the text. |
| `mode`, `strength` | Use `raw` for original color, `multiply` for dark ink or `blue` to attenuate blue rules. Strength is 0–100. |

Set `lang` to `zh` or `en`. For a simple private editable HTML, the compiler uses only Python's standard library.

```sh
python scripts/letter.py /private/job/plan.json /private/job/proof-01
```

Open the resulting `letter.local.html` and download the desired format. This HTML can embed original bytes, including photo metadata. Keep it private. Automatic PDF export is optional and runs the same studio in a local browser. It requires Python Playwright and Chrome, Edge or a Playwright Chromium installation.

```sh
python -m pip install playwright
python scripts/letter.py /private/job/plan.json /private/job/proof-02 --pdf a5 a4 blank
```

If there is no browser, install one with `python -m playwright install chromium` or give the HTML to the user. Check that all outputs were actually created. A page that overflows in the export browser requires a new split. Do not claim success based on the existence of HTML alone.

## Batch scan layout

Use an empty front per prepared design, with the back photos listed in order. Keep the PDF in the same private folder as the plan and pass its relative name. The following plan sets two illustrated fronts. Replace the photo paths with the actual files.

```json
{"version":1,"lang":"en","pages":[
  {"theme":"sea","photos":["pier.jpg"],"pattern":"sea","opacity":13},
  {"theme":"box","photos":["move.jpg"],"pattern":"box","density":85}
]}
```

```sh
python scripts/letter.py /private/job/plan.json /private/job/proof-03 --scans notes.pdf --strategy rows --sheets 2 --pdf a5 a4
```

This route needs Python Playwright and a local browser. It runs the same proof logic offline. Multiple scans may follow `--scans`. One template allows automatic page count. Multiple templates default to that many leaves. Use `--strategy whole` without a target for one intact page per scan, `--keep-margins` or `--keep-rules` to preserve those details, and `--no-ocr` to skip color recognition. With `--strategy auto`, remove the target or explicitly review line mode if the scan contains intact blocks. Review the resulting private HTML before printing.

## Check the physical result

- Confirm names, dates, page boundaries and order against the latest source. When using text, compare the concatenated planned strings with the intended text and inspect the last words on every rendered page. A PDF export contains visible raster pages only. It has no searchable transcription. Fonts and line breaks can differ between systems.
- For ink use **Inspect original & result / 对照原稿和处理结果**. Zoom in on dots and long strokes sitting on blue lines. Blue-rule mode may fade blue ink. Reduce strength or use original color if anything is missing. Never validate ink by comparing text counts alone.
- A5 duplex is portrait at actual size, long-edge flip, one leaf per sheet. A4 duplex is landscape at actual size, short-edge flip. Disable the printer's extra booklet or multiple-pages setting. Cut at the center marks. Print one trial sheet before a full run.
- A4 pairs `front 1 | front 2` with `back 2 | back 1`. An odd last leaf keeps the spare half empty on opposite sides. A5 blank fronts are single-sided. On non-borderless devices the outer art may crop slightly. Check the printer's margins.
- Source photographs can themselves contain writing. If no visible words are allowed on the reverse, choose suitable photos and paper. Inspect the actual PDF, not just the plan. Never publish personal drafts, scans or print files by default.
