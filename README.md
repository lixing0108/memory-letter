<p align="center"><b>English</b> &nbsp;·&nbsp; <a href="README.zh-CN.md">简体中文</a></p>

# Memory Letter

![Memory Letter. A handwritten-style letter about missing a tram, with the seaside photograph on the other side.](docs/cover-en.jpg)

**Turn a photo into a letter you can flip over.** Write on illustrated paper, put the memory that inspired it on the back, and print both sides at home.

[**Full studio · 25.6 MB**](skills/memory-letter/assets/studio.html?raw=true) &nbsp;·&nbsp; [**Lite · 3 MB**](docs/Memory-Letter-Lite.html?raw=true) &nbsp;·&nbsp; [Use the Agent Skill](#use-the-agent-skill) &nbsp;·&nbsp; [See the art prompts](examples/prompts.md)

> I saw the tram coming. Then you reached over to hold my hat against the wind, and I wanted to miss it.

Pick the small thing only the two of you remember. The letter can tell half the story. Turning it over tells the rest.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/sheets-en.jpg">
  <img src="docs/flip-en.webp" alt="Three letter fronts flip to reveal the tram, a cat in a moving box and Grandma handing over a peeled mandarin." width="100%">
</picture>

All three stories and their AI-generated photos and illustrations are fictional. [Still preview](docs/sheets-en.jpg) · [Example plan](examples/en.json)

## Make one today

1. **Open the studio.** Save [studio.html](skills/memory-letter/assets/studio.html?raw=true) and open it in a browser. If you see source code, save the file as HTML. You can also download the repository ZIP, extract it and open `index.html`.
2. **Choose a sheet and click Write mine.** Type your note and choose **Auto layout**, or import images and scanned PDFs. Add up to four back photos. Click the paper to turn it over.
3. **Take it to a printer.** Pick A5 or A4 and download the PDF. You can also export blank stationery to write on by hand.

No sign-up, build step or API key for the studio. It runs offline. **Save draft** downloads a private JSON file. Reopen it with **Open**. The studio does not autosave.

## Try a ruled page first

Click **Try a sample** to see a ruled sheet turn into illustrated stationery. Switch stories and see how the available space changes the layout. The practice scans use fictional writing set in system fonts. Import a scan of your own pen strokes whenever you’re ready.

![The selected lines in a ruled scan and the corresponding A5 proof, side by side.](docs/proof-en.jpg)

| What you have | How the studio helps |
| --- | --- |
| A long draft | Measures lines inside the writing area, prefers natural breaks and checks that the pieces reproduce your text exactly. |
| Scanned PDFs and images | Locates rules and ink lines, then reflows the actual pen strokes. Keep sparse notes and sketches intact. |
| Several illustrated sheets | Fills prepared empty fronts in order. Their photos stay on the corresponding backs. Set a target count for reflowed scans. |
| Words you want to stand out | Tints greetings, affection, remembered moments and dates separately. Set custom text highlights, or drag over scan details to add and remove a tint. |

**Full** includes offline phrase recognition for scan tints. It uses the detected words only to locate areas of ink. **Lite** keeps PDF import, line reflow, typed highlights and manual scan tints. Try a recent desktop Chrome or Edge browser for long manuscripts.

## Patterns from the memory

Tiny sails, paws or citrus follow the scene. Keep them faint, change the spacing or give the next sheet a fresh arrangement. There are also little love notes, dots, grids, rules and a plain option. Choose **Use a personal motif** to repeat a doodle with a white or transparent background. Blank fronts keep the design for writing by hand.

![Three matching patterns on the tram, moving day and orange stationery.](docs/patterns-en.jpg)

[See the full editing desk](docs/desk-en.jpg)

**Want your photo drawn into the paper?** Click **Get an art prompt for this layout**. The prompt describes the chosen style and the space your letter needs. It contains no photo or letter text. Give it and an approved photo to your preferred image tool. Then import the illustration with **Change paper**. You can also use the three included papers without an AI service.

## Use the Agent Skill

An assistant can help you find a scene, preserve your writing voice, plan artwork from references and assemble several matching pages. Review the [skill instructions](skills/memory-letter/SKILL.md) first.

With the repo extracted as `memory-letter` inside your current directory, install into a Codex project using the [skills CLI](https://github.com/vercel-labs/skills).

```sh
npx skills add ./memory-letter --skill memory-letter -a codex --copy
```

Or copy the whole [skills/memory-letter](skills/memory-letter) directory into the skill directory supported by your agent. The folder containing `SKILL.md` should be named `memory-letter`. Reload the agent, then try one of these requests.

> $memory-letter I have a picture of our cat peeking out of a box on moving day. Help me turn it into one letter. Keep the checked towel in the illustration. Put the original photo on the reverse. Ask me before using any external image service.

> $memory-letter Keep my exact wording. Turn these three scans into an A4 duplex letter with a different photo on the back of each sheet. Show me any uncertain ink before export.

The local tools do not require an AI account. A separate assistant or art provider has its own data handling. Check what you share with it.

## Print without guessing

| Output | Printer setup | Finish |
| --- | --- | --- |
| A5 | Portrait · actual size · duplex long edge | One letter per sheet |
| A4 | Landscape · actual size · duplex short edge | Cut at the center marks |
| Blank A5 | Portrait · single-sided | Write on the paper yourself |
| PNG | The currently visible side | 1748 × 2480 pixels |

Test one sheet first. A4 output already reverses the back pair. Leave your printer's booklet and multiple-pages options off. The spare half of an odd job stays empty. On non-borderless printers, the very edge of the art may be trimmed.

**For real handwriting**, compare the cleaned scan with its original. Blue ink can fade when suppressing blue rules. Use original color if needed. Recognition can miss or misplace a tint. Inspect signatures, punctuation and ink that overlaps a rule, especially where the two look identical. Exported PDFs contain flattened page images with no searchable transcript.

## Reproduce the demo

From the repository root, Python 3.10+ is enough to build a private, editable HTML file.

```sh
python skills/memory-letter/scripts/letter.py examples/en.json out/my-first-letter
```

Open `out/my-first-letter/letter.local.html`. For batch PDF export, contact sheets or scan preparation, see the [plan and print guide](skills/memory-letter/references/studio.md). For alternatives to a literal retelling, see [story and art direction](skills/memory-letter/references/story.md).

## Make it yours

New stationery ideas, language improvements and printer reports are welcome. [How to contribute](CONTRIBUTING.md) · [MIT for project code](LICENSE) · [Bundled components and licenses](THIRD-PARTY.txt)

Keep your real photos, letters, scans and drafts outside a public repository. Use the fictional examples for bug reports. If you already know who you would write to, a **Star** will help you find the project on their next birthday.
