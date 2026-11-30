# Slides

[`MAF-Agent-Harness-Workshop.pptx`](MAF-Agent-Harness-Workshop.pptx) is the 33-slide deck for the one-hour session.
The speaker notes on each slide include timing cues. To present it, start with the
[facilitator guide](../docs/facilitator-guide.md).

The deck is generated with [pptxgenjs](https://gitbrent.github.io/PptxGenJS/), so edit the source rather than the
`.pptx`:

| Path | Contents |
| --- | --- |
| `build-deck.js` | Entry point. Builds the deck from the modules below |
| `lib/theme.js` | Colours, fonts, icon rendering and the code syntax highlighter |
| `lib/helpers.js` | Shared building blocks: titles, cards, pills, terminal/code panels, section and demo slides |
| `lib/deck-intro.js` … `lib/deck-outro.js` | Slide content and speaker notes: intro, modules 1–4, wrap-up |

## Rebuild

Requires Node.js 18+.

```bash
cd slides
npm install
npm run build              # writes MAF-Agent-Harness-Workshop.pptx
```

## Check the result (Windows + PowerPoint)

```powershell
pwsh -File render-slides.ps1   # exports every slide to render/slide-NN.png (git-ignored)
```

Look through the images for overflowing or overlapping text after you change any content.
