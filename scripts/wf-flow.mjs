// The wireframes' paths, played in a browser (docs/wireframes.md, Motion and paths): each line of the motion table
// that a machine can check, on the build. Fades only; what matters is that every click lands where it should and
// brings you back where you were.
//
//   npm run wf-flow              builds when dist/ is behind; exits 1 on a failure
//
// What it plays, on the pages that have what each needs (the kit has all of it):
//   page      a link to another page opens it at its top
//   back      back brings the page back to the scroll it had (2 px)
//   menu      Menu opens it over the page without moving it; Escape closes it, same place, the focus back on Menu
//   section   a menu link to the page you are on closes the menu and lands its section under the bar (4 px)
//   close     a page with Close (Contact) goes back to the exact place you came from
//   filter    a filter keeps only its group, the address says ?group=, a reload keeps it
//   video     a film opens the video view; Escape closes it at the same place
//   sent      a form's button shows its confirmation in the form's place, on the same page
//   outside   a link that leaves the site is not followed: the toast names where it goes
//   nothing   a button with nothing behind it says so in the toast
//   calm      with less motion asked: no fade (--wf-fade 0ms), no smooth scroll
import { DIST, buildIfStale, serve, launch, stat, fail } from "./lib/site.mjs";
import { map } from "./lib/wf.mjs";
import path from "node:path";

if (!map()) {
  console.log("No wireframes here (src/data/wf/site.json).");
  process.exit(0);
}
buildIfStale({ env: { OP_RULES: "warn" } });
if (!stat(path.join(DIST, "wf"))?.isDirectory()) fail("No dist/wf/: the build made no wireframe.");

const server = await serve();
const browser = await launch(() => server.close());
const results = [];
const check = (name, ok, said) => results.push({ name, ok: !!ok, said });
const FADE = 700; // ms: a fade (250) and the page settled

const fresh = async (motion = "no-preference") => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: motion });
  const page = await context.newPage();
  const errors = [];
  // a cross-document fade the browser skips (a page left before it was ready) is the browser's, not the page's
  page.on("pageerror", (e) => { if (!/Transition was aborted|ViewTransition/.test(e.message)) errors.push(e.message); });
  return { context, page, errors };
};
const go = async (page, url) => {
  await page.goto(`${server.base}${url}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
};
const scrollTo = async (page, y) => {
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
  await page.waitForTimeout(100);
  return page.evaluate(() => Math.round(window.scrollY));
};
const y = (page) => page.evaluate(() => Math.round(window.scrollY));
const near = (a, b, d = 2) => Math.abs(a - b) <= d;

const manifest = await (await fetch(`${server.base}/site.json`)).json();
// the map's order: its pages, then the templates' items, then the kit
const rank = (p) => {
  const i = (manifest.wireframes?.order ?? []).findIndex((o) => o.id === p.wireframe.id && p.wireframe.kind === "page");
  return i >= 0 ? i : p.wireframe.kind === "kit" ? 1e4 : 1e3;
};
const wfPages = manifest.pages.filter((p) => p.wireframe).sort((a, b) => rank(a) - rank(b));
// the kit is not one of the pages OP System lists: its address is the map's own (`wireframes.kit`)
if (manifest.wireframes?.kit) wfPages.push({ path: manifest.wireframes.kit, wireframe: { kind: "kit", id: "kit" } });
const urlOf = (p) => `/${p.path.replace(/\/?$/, "/")}`;
const order = [...wfPages.filter((p) => p.wireframe.kind !== "kit"), ...wfPages.filter((p) => p.wireframe.kind === "kit")];
// the first page that has what a scenario needs
const findPage = async (page, selector) => {
  for (const p of order) {
    await go(page, urlOf(p));
    if (await page.locator(selector).count()) return urlOf(p);
  }
  return null;
};

try {
  // page, back
  {
    const { context, page, errors } = await fresh();
    const home = urlOf(order[0]);
    await go(page, home);
    const at = await scrollTo(page, 900);
    const link = page.locator("main a[href^='/wf/']:not([href*='#']):not([href='/wf/'])").first();
    const to = await link.getAttribute("href");
    await link.scrollIntoViewIfNeeded();
    const before = await scrollTo(page, at);
    await page.evaluate((href) => { location.href = href; }, to);
    await page.waitForLoadState("load");
    await page.waitForTimeout(FADE);
    check("page", (await y(page)) === 0, `${home} to ${to}: the new page at its top (${await y(page)} px)`);
    await page.goBack({ waitUntil: "load" });
    await page.waitForTimeout(FADE);
    const back = await y(page);
    check("back", near(back, before), `back on ${home}: ${back} px, was ${before}`);
    check("no error", !errors.length, errors.join("; ") || "no script error");
    await context.close();
  }

  // menu, section
  {
    const { context, page } = await fresh();
    const url = await findPage(page, "[data-wf-menu-open]");
    if (!url) check("menu", false, "no page with Menu");
    else {
      await go(page, url);
      const at = await scrollTo(page, 700);
      // as a person does it with the keyboard: a pointer's click in Playwright scrolls a sticky bar's button « into view »
      await page.locator("[data-wf-menu-open]").focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(FADE);
      const open = await page.evaluate(() => document.getElementById("wf-menu")?.open);
      const still = await y(page);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(FADE);
      const closed = await page.evaluate(() => !document.getElementById("wf-menu")?.open);
      const focus = await page.evaluate(() => document.activeElement?.hasAttribute("data-wf-menu-open"));
      check("menu", open && closed && near(still, at) && near(await y(page), at) && focus,
        `opened ${open}, page held at ${still} (was ${at}), closed ${closed} at ${await y(page)}, focus on Menu ${focus}`);
    }
    // a menu link to a section of the page it is on
    let done = false;
    for (const p of order) {
      await go(page, urlOf(p));
      const hrefs = await page.locator("#wf-menu a[data-wf-menu-link]").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      const here = new URL(page.url());
      const own = hrefs.find((h) => h && h.includes("#") && new URL(h, here).pathname.replace(/\/$/, "") === here.pathname.replace(/\/$/, ""));
      if (!own) continue;
      await page.locator("[data-wf-menu-open]").focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(FADE);
      await page.locator(`#wf-menu a[href="${own}"]`).click();
      await page.waitForTimeout(1500);
      const r = await page.evaluate((id) => {
        const el = document.getElementById(id);
        const bar = document.querySelector(".wf-nav.is-sticky")?.getBoundingClientRect().height ?? 0;
        return { top: el ? Math.round(el.getBoundingClientRect().top) : null, bar: Math.round(bar), open: document.getElementById("wf-menu")?.open };
      }, decodeURIComponent(own.split("#")[1]));
      check("section", r.top !== null && near(r.top, r.bar, 4) && !r.open, `${urlOf(p)} › menu › ${own}: the section at ${r.top} px, the bar ${r.bar} px high, menu closed ${!r.open}`);
      done = true;
      break;
    }
    if (!done) check("section", true, "no menu link to a section of its own page (nothing to play)");
    await context.close();
  }

  // close
  {
    const { context, page } = await fresh();
    let played = false;
    const closers = wfPages.filter((p) => p.wireframe.kind !== "kit");
    for (const p of order) {
      await go(page, urlOf(p));
      const links = await page.locator("main a[href^='/wf/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      for (const href of links.reverse()) { // the last such link, far down the page: a place worth coming back to
        const target = closers.find((c) => urlOf(c) === new URL(href, "http://x").pathname.replace(/\/?$/, "/"));
        if (!target) continue;
        // does that page close?
        const probe = await browser.newPage();
        await probe.goto(`${server.base}${href}`);
        const closes = await probe.locator("[data-wf-back]").count();
        await probe.close();
        if (!closes) continue;
        const link = page.locator(`main a[href="${href}"]`).last();
        await link.evaluate((a) => a.scrollIntoView({ block: "center", behavior: "instant" }));
        await page.waitForTimeout(100);
        const at = await y(page);
        await link.click();
        await page.waitForLoadState("load");
        await page.waitForTimeout(FADE);
        await page.locator("[data-wf-back]").first().click();
        await page.waitForLoadState("load");
        await page.waitForTimeout(FADE);
        const back = await y(page);
        check("close", page.url().endsWith(urlOf(p)) && near(back, at), `${urlOf(p)} › ${href} › Close: back on ${new URL(page.url()).pathname} at ${back} px (was ${at})`);
        played = true;
        break;
      }
      if (played) break;
    }
    if (!played) check("close", true, "no page with Close (nothing to play)");
    // opened at its own address in a new tab, Close goes home (Close goes back to the last page of the tab: Dec 1, so
    // each page is opened in a tab of its own, with nothing behind it)
    const own = closers.find((c) => c.wireframe.kind === "page");
    if (played && own) {
      for (const p of closers) {
        const fresh2 = await browser.newPage();
        await fresh2.goto(`${server.base}${urlOf(p)}`);
        if (!(await fresh2.locator("[data-wf-back]").count())) {
          await fresh2.close();
          continue;
        }
        await fresh2.locator("[data-wf-back]").first().click();
        await fresh2.waitForLoadState("load");
        check("close alone", new URL(fresh2.url()).pathname === "/wf/", `${urlOf(p)} opened alone › Close: ${new URL(fresh2.url()).pathname}`);
        await fresh2.close();
        break;
      }
    }
    await context.close();
  }

  // filter
  {
    const { context, page } = await fresh();
    const url = await findPage(page, "[data-wf-filter]:not([data-wf-filter=''])");
    if (!url) check("filter", true, "no filters (nothing to play)");
    else {
      await go(page, url);
      const f = page.locator("[data-wf-filter]:not([data-wf-filter=''])").first();
      const group = await f.getAttribute("data-wf-filter");
      await f.click();
      await page.waitForTimeout(FADE);
      const state = () =>
        page.evaluate((g) => {
          const all = [...document.querySelectorAll("[data-wf-group]")];
          const shown = all.filter((el) => !el.closest("[hidden]"));
          return { total: all.length, shown: shown.length, wrong: shown.filter((el) => !el.dataset.wfGroup.split(/\s+/).includes(g)).length, q: new URL(location.href).searchParams.get("group") };
        }, group);
      const a = await state();
      await page.reload({ waitUntil: "load" });
      await page.waitForTimeout(300);
      const b = await state();
      check("filter", a.q === group && a.shown > 0 && a.shown < a.total && !a.wrong && b.q === group && b.shown === a.shown && !b.wrong,
        `${url} › ${group}: ${a.shown} of ${a.total} shown, ?group=${a.q}; after a reload ${b.shown} shown, ?group=${b.q}`);
    }
    await context.close();
  }

  // video
  {
    const { context, page } = await fresh();
    const url = await findPage(page, "[data-wf-play]");
    if (!url) check("video", true, "no film (nothing to play)");
    else {
      await go(page, url);
      const film = page.locator("[data-wf-play]").first();
      await film.scrollIntoViewIfNeeded();
      const at = await y(page);
      await film.click();
      await page.waitForTimeout(FADE);
      const open = await page.evaluate(() => ({ open: document.getElementById("wf-player")?.open, title: document.querySelector("[data-wf-play-title]")?.textContent }));
      await page.keyboard.press("Escape");
      await page.waitForTimeout(FADE);
      const closed = await page.evaluate(() => !document.getElementById("wf-player")?.open);
      check("video", open.open && !!open.title && closed && near(await y(page), at), `${url}: opened with « ${open.title} », closed ${closed}, at ${await y(page)} px (was ${at})`);
    }
    await context.close();
  }

  // sent: a form's confirmation takes the form's place, on the same page
  {
    const { context, page } = await fresh();
    const url = await findPage(page, "main [data-wf-form]:has([data-wf-sent])");
    if (!url) check("sent", true, "no form with a confirmation (nothing to play)");
    else {
      await go(page, url);
      const form = page.locator("main [data-wf-form]:has([data-wf-sent])").first();
      await form.scrollIntoViewIfNeeded();
      const was = page.url();
      await form.locator("button[type=submit]").click();
      await page.waitForTimeout(FADE);
      const r = await form.evaluate((f) => ({
        sent: f.classList.contains("is-sent"),
        shown: !!f.querySelector("[data-wf-sent]")?.offsetParent,
        fields: !!f.querySelector(".wf-form-fields")?.offsetParent,
      }));
      check("sent", r.sent && r.shown && !r.fields && page.url() === was, `${url}: confirmation shown ${r.shown}, fields gone ${!r.fields}, same page ${page.url() === was}`);
    }
    await context.close();
  }

  // toast: a link that leaves the site is not followed and says where it goes; a button with nothing behind it says so
  {
    const { context, page } = await fresh();
    const said = () => page.evaluate(() => { const t = document.getElementById("wf-toast"); return t && t.matches(":popover-open") ? t.textContent : ""; });
    const out = await findPage(page, "main a[href^='http']:not([href*='localhost']):not([href*='127.0.0.1'])");
    if (!out) check("outside", true, "no link that leaves the site (nothing to play)");
    else {
      await go(page, out);
      const link = page.locator("main a[href^='http']:not([href*='localhost']):not([href*='127.0.0.1'])").first();
      const host = await link.evaluate((a) => a.hostname.replace(/^www\./, ""));
      const was = page.url();
      await link.click();
      await page.waitForTimeout(FADE);
      const text = await said();
      check("outside", page.url() === was && text.includes(host), `${out}: stayed ${page.url() === was}, toast « ${text} »`);
    }
    const none = await findPage(page, "main [data-wf-nothing]");
    if (!none) check("nothing", true, "no button with nothing behind it (nothing to play)");
    else {
      await go(page, none);
      await page.locator("main [data-wf-nothing]").first().click();
      await page.waitForTimeout(FADE);
      const text = await said();
      check("nothing", !!text, `${none}: toast « ${text} »`);
    }
    await context.close();
  }

  // calm
  {
    const { context, page } = await fresh("reduce");
    await go(page, urlOf(order[0]));
    const r = await page.evaluate(() => ({
      fade: getComputedStyle(document.documentElement).getPropertyValue("--wf-fade").trim(),
      scroll: getComputedStyle(document.documentElement).scrollBehavior,
    }));
    check("calm", ["0ms", "0s", "0"].includes(r.fade) && r.scroll === "auto", `less motion: --wf-fade ${r.fade}, scroll-behavior ${r.scroll}`);
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}

const failed = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? "ok  " : "FAIL"} ${r.name.padEnd(12)} ${r.said}`);
console.log(`\nWF-FLOW: ${results.length - failed.length} of ${results.length} paths hold.`);
if (failed.length) process.exit(1);
