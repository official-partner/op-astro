// The pictures a reader sees before they are ready (Official Partner, Dec 7, 2026: docs/media.md). Each page is opened
// as a phone on 4G would get it (9 Mbps down, 85 ms of latency, the cache empty): the time its first screen takes to
// show all its pictures is said, it is read for 2 s, then the page is read from top to bottom at one screen a second, a
// look every 100 ms.
// A picture counts when it comes into view with nothing to show yet; a video when it is in view and has no frame yet
// (said, never a failure: its still picture shows meanwhile). The target is zero.
//
//   npm run media -- <page...> [width...]      npm run media -- all      npm run media -- accueil 390
//
// 1440 and 390 unless widths are given. It exits 1 when a picture was seen empty.
import { asked, buildIfStale, fail, launch, pagesOf, prepare, seconds, serve } from "./lib/site.mjs";

const NETWORK = { offline: false, latency: 85, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 };
const STEP = 100; // ms between two looks
// how fast the page is read: a screen a second (MEDIA_PACE=3: three, a flick), after the first screen is read for 2 s
// (MEDIA_REST, in ms)
const PER_STEP = Number(process.env.MEDIA_PACE || 1) / 10;
const REST = Number(process.env.MEDIA_REST ?? 2000);
const started = Date.now();
const args = process.argv.slice(2);
if (!args.some((a) => !a.startsWith("--")))
  fail("Which page? npm run media -- <page...> [width...]\n  npm run media -- accueil\n  npm run media -- all");
buildIfStale({ env: { OP_RULES: "warn" } });
const pages = pagesOf();
const { names, widths } = asked(args, pages, [1440, 390]);
const server = await serve();
const browser = await launch(server.close);

// Runs in the page: what is in view now and not ready, by a name a person can find
const look = () => {
  const inView = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    const style = getComputedStyle(el);
    return style.visibility !== "hidden" && Number(style.opacity) > 0.05;
  };
  const name = (el) => (el.currentSrc || el.getAttribute("src") || el.dataset.src || "").split("/").pop().split("?")[0] || el.outerHTML.slice(0, 60);
  return {
    images: [...document.images].filter(inView).map((img) => ({ name: name(img), empty: !img.complete || img.naturalWidth === 0 })),
    videos: [...document.querySelectorAll("video")].filter(inView).map((v) => ({ name: name(v), empty: v.readyState < 2 })),
    end: scrollY + innerHeight >= document.documentElement.scrollHeight - 2,
  };
};

let failed = 0;
for (const name of names) {
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Network.emulateNetworkConditions", NETWORK);
    await prepare(page, { name, width });
    await page.goto(server.base + pages.get(name), { waitUntil: "load", timeout: 60000 });
    // the first screen: until every picture in it shows (10 s at most)
    const opened = Date.now();
    while (Date.now() - opened < 10000 && (await page.evaluate(look)).images.some((i) => i.empty)) await page.waitForTimeout(50);
    const first = Date.now() - opened;
    await page.waitForTimeout(REST);
    const empty = new Map(), seen = new Set(), videos = new Map();
    for (let t = 0; t < 600; t += 1) {
      const now = await page.evaluate(look);
      for (const i of now.images) {
        seen.add(i.name);
        if (i.empty) empty.set(i.name, (empty.get(i.name) || 0) + STEP);
      }
      for (const v of now.videos) if (v.empty) videos.set(v.name, (videos.get(v.name) || 0) + STEP);
      if (now.end) break;
      await page.evaluate((f) => window.scrollBy(0, innerHeight * f), PER_STEP);
      await page.waitForTimeout(STEP);
    }
    const label = `${name} at ${width}`;
    if (empty.size) {
      failed += 1;
      console.log(`  FAIL ${label}: ${empty.size} of ${seen.size} pictures seen empty`);
      for (const [n, ms] of empty) console.log(`       ${n}, ${ms} ms`);
    } else console.log(`  ok   ${label}: ${seen.size} pictures, none seen empty`);
    console.log(`       the first screen's pictures all shown ${first} ms after the page's load`);
    for (const [n, ms] of videos) console.log(`       a video without its first frame for ${ms} ms: ${n}`);
    await context.close();
  }
}
await browser.close();
server.close();
console.log(`${failed ? `${failed} failed` : "none seen empty"} (${seconds(started)} s)`);
process.exit(failed ? 1 : 0);
