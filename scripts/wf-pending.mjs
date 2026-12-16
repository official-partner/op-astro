// What the client still writes or decides, page by page (docs/wireframes.md, Pending): every text whose state is
// write (lorem, the orange ground), decide (the deck leaves it open) or proposed (ours), in the map's order, then
// the menu and the foot, then each template's items. A list to read, or to send to the client; it never fails.
//
//   npm run wf-pending            the list
//   npm run wf-pending -- --json  the same as JSON
import { map, pages, items, texts } from "./lib/wf.mjs";

const m = map();
if (!m) {
  console.log("No wireframes here (src/data/wf/site.json).");
  process.exit(0);
}
const STATES = ["write", "decide", "proposed"];
const SAID = { write: "to write", decide: "to decide", proposed: "proposed" };
const report = [];
const add = (title, file, list) => {
  const found = list.filter((t) => t.state);
  report.push({ title, file, counts: Object.fromEntries(STATES.map((s) => [s, found.filter((t) => t.state === s).length])), texts: found });
};
for (const p of pages()) {
  if (p.kind === "page") add(`${p.title}${p.option ? ` (an option of ${p.option})` : ""}`, p.file, texts(p.data.items, "items"));
  else {
    add(`${p.id} (the template of ${p.collection})`, p.file, texts(p.data.items, "items").filter((t) => !/\{/.test(t.text)));
    for (const it of items(p.collection)) {
      if (it.data.visible === false) continue;
      add(`  ${it.data.name ?? it.data.title ?? it.id}`, it.file, texts(it.data, ""));
    }
  }
}
add("The banner, the menu and the foot", "src/data/wf/site.json", texts({ banner: m.banner, menu: m.menu, footer: m.footer, nav: m.nav }, ""));

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 1));
  process.exit(0);
}
const total = Object.fromEntries(STATES.map((s) => [s, report.reduce((n, r) => n + r.counts[s], 0)]));
for (const r of report) {
  const n = STATES.map((s) => r.counts[s] && `${r.counts[s]} ${SAID[s]}`).filter(Boolean);
  console.log(`${r.title}  ${n.length ? n.join(", ") : "nothing waits"}  (${r.file})`);
  for (const t of r.texts) console.log(`    ${SAID[t.state].padEnd(9)} ${t.where}: ${t.text.length > 90 ? `${t.text.slice(0, 89)}…` : t.text}`);
}
console.log(`\nWF-PENDING: ${total.write} to write, ${total.decide} to decide, ${total.proposed} proposed.`);
