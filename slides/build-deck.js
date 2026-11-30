// Builds slides/MAF-Agent-Harness-Workshop.pptx.   Usage (from slides/):  npm install && npm run build
const fs = require("fs");
const path = require("path");
const JSZip = require("jszip");
const pptxgen = require("pptxgenjs");
const { iconData } = require("./lib/theme");
const { makeHelpers } = require("./lib/helpers");

async function main() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; // 13.333" x 7.5"
  pres.author = "MAF Agent Harness workshop";
  pres.title = "Agent Harness with Microsoft Agent Framework";
  pres.subject = "Build your own claw with the Microsoft Agent Framework harness and Microsoft Foundry";

  const cache = new Map();
  const icon = async (Comp, color) => {
    if (typeof Comp !== "function") throw new Error("Unknown react-icons component (check the icon name).");
    const key = `${Comp.name}:${color}`;
    if (!cache.has(key)) cache.set(key, await iconData(Comp, color));
    return cache.get(key);
  };

  const h = makeHelpers(pres);
  for (const part of ["deck-intro", "deck-m1", "deck-m2", "deck-m3", "deck-m4", "deck-outro"]) {
    await require(`./lib/${part}`)(pres, h, icon);
  }

  // pptxgenjs writes an <a:pPr> before every run of a paragraph. OOXML allows one, before the first run, and
  // PowerPoint applies only that one, so drop the rest to keep the file valid for stricter readers.
  const zip = await JSZip.loadAsync(await pres.write({ outputType: "nodebuffer" }));
  for (const name of Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
    const xml = await zip.file(name).async("string");
    zip.file(name, xml.replace(/<a:p>([\s\S]*?)<\/a:p>/g, (_, inner) => {
      let afterRun = false;
      const body = inner.replace(/<a:pPr\b[^>]*?\/>|<a:pPr\b[^>]*>[\s\S]*?<\/a:pPr>|<a:r>|<a:br\b/g, (m) => {
        if (!m.startsWith("<a:pPr")) {
          afterRun = true;
          return m;
        }
        return afterRun ? "" : m;
      });
      return `<a:p>${body}</a:p>`;
    }));
  }
  const out = path.join(__dirname, "MAF-Agent-Harness-Workshop.pptx");
  fs.writeFileSync(out, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log(`Wrote ${out} (${pres.slides.length} slides)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
