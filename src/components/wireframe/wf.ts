/* The wireframes' one script (docs/wireframes.md, Motion and paths). The browser does the rest: a page change is a
   real page with its own fade (@view-transition in wireframe.css), back restores the scroll by itself, the menu and
   the video view are <dialog>s (Escape closes them, the focus comes back). What is left:
   - the menu: open, close, and a link to the page you are on closes it and goes to its section;
   - Close (data-wf-back): back to the last page, at the place it was left (WireframeLayout's head script), else the home;
   - the filters: keep what carries the chosen group, the address keeps it (?group=), read again at load;
   - the video view: filled from the card that plays it;
   - a copy of a fact; a form that sends nothing; a choice picked from the address (?service=events). */
import { onPage } from "@/utils/page";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** A change of the page in a fade, where the browser can and motion is welcome. */
const fade = (change: () => void) => {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (doc.startViewTransition && !calm()) doc.startViewTransition(change);
  else change();
};
const dialog = (id: string) => document.getElementById(id) as HTMLDialogElement | null;
const samePage = (url: URL) => url.origin === location.origin && url.pathname.replace(/\/$/, "") === location.pathname.replace(/\/$/, "");

onPage((signal) => {
  const menu = dialog("wf-menu");
  const player = dialog("wf-player");
  const on = (type: string, handler: (e: Event) => void) => document.addEventListener(type, handler, { signal });

  on("click", (e) => {
    const at = e.target instanceof Element ? e.target : null;
    if (!at) return;

    // the menu
    if (at.closest("[data-wf-menu-open]")) return menu?.showModal();
    if (at.closest("[data-wf-menu-close]")) return menu?.close();
    const inMenu = at.closest<HTMLAnchorElement>("a[data-wf-menu-link]");
    if (inMenu) {
      const url = new URL(inMenu.href);
      if (!samePage(url)) return;
      e.preventDefault();
      menu?.close();
      const target = url.hash ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
      history.pushState(null, "", url.hash || url.pathname);
      if (target) target.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
      else scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
      return;
    }

    // Close: back to the last page that was not a short stop, at the place it was left (the layout's head script keeps
    // both and puts it back before the page shows); its own link (the home) when there is none. A page's address,
    // whole: in OP System's frame the wireframes sit under the proxy's path, where /wf/ alone does not lead
    const back = at.closest<HTMLAnchorElement>("[data-wf-back]");
    if (back) {
      let from = "";
      try {
        from = sessionStorage.getItem("wf-from") ?? "";
      } catch {
        from = "";
      }
      if (from && from !== location.href) {
        e.preventDefault();
        try {
          sessionStorage.setItem("wf-back", from);
        } catch {}
        location.href = from;
      }
      return;
    }

    // a copy of a fact
    const copy = at.closest<HTMLElement>("[data-wf-copy]");
    if (copy) {
      navigator.clipboard?.writeText(copy.dataset.wfCopy ?? "").catch(() => {});
      copy.setAttribute("aria-live", "polite");
      return;
    }

    // a filter
    const filter = at.closest<HTMLAnchorElement>("[data-wf-filter]");
    if (filter) {
      e.preventDefault();
      const group = filter.dataset.wfFilter ?? "";
      const url = new URL(location.href);
      if (group) url.searchParams.set("group", group);
      else url.searchParams.delete("group");
      history.replaceState(history.state, "", url);
      fade(() => show(group));
      return;
    }

    // a film
    const play = at.closest<HTMLElement>("[data-wf-play]");
    if (play && player) {
      let film: { title?: string; kind?: string; by?: string; byTo?: string } = {};
      try {
        film = JSON.parse(play.dataset.wfPlay ?? "{}");
      } catch {
        film = {};
      }
      const set = (name: string, text?: string) => {
        const el = player.querySelector<HTMLElement>(`[data-wf-play-${name}]`);
        if (!el) return el;
        el.textContent = text ?? "";
        el.hidden = !text;
        return el;
      };
      set("title", film.title);
      set("kind", film.kind);
      const by = set("by", film.by) as HTMLAnchorElement | null;
      if (by) by.href = film.byTo || "/wf/";
      player.showModal();
      return;
    }
    if (at.closest("[data-wf-player-close]")) player?.close();
  });

  // a form shows what is asked and sends nothing
  on("submit", (e) => {
    if ((e.target as Element | null)?.closest("[data-wf-form]")) e.preventDefault();
  });

  // the filters: what carries the group stays, under the filters
  const show = (group: string) => {
    document.querySelectorAll<HTMLElement>("[data-wf-group]").forEach((el) => {
      const groups = (el.dataset.wfGroup ?? "").split(/\s+/);
      el.hidden = !!group && !groups.includes(group);
    });
    document.querySelectorAll<HTMLAnchorElement>("[data-wf-filter]").forEach((f) => {
      const on = (f.dataset.wfFilter ?? "") === group;
      f.classList.toggle("is-line", !on);
      f.setAttribute("aria-pressed", on ? "true" : "false");
    });
  };
  const params = new URLSearchParams(location.search);
  if (document.querySelector("[data-wf-filters]")) show(params.get("group") ?? "");

  // a choice picked from the address: ?service=events
  document.querySelectorAll<HTMLFormElement>("[data-wf-form]").forEach((form) => {
    for (const [name, value] of params) {
      const input = [...form.querySelectorAll<HTMLInputElement>("input[type=radio]")].find((i) => i.name === name && i.value === value);
      if (input) input.checked = true;
    }
  });
});
