// Builds slides/MAF-Agent-Harness-Workshop.pptx.   Usage (from slides/):  npm install && npm run build
const path = require("path");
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

  const out = path.join(__dirname, "MAF-Agent-Harness-Workshop.pptx");
  await pres.writeFile({ fileName: out });
  console.log(`Wrote ${out} (${pres.slides.length} slides)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
