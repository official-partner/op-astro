/* The wireframes' one script (docs/wireframes.md, Motion and paths). The browser does the rest: a page change is a
   real page with its own fade (@view-transition in wireframe.css), back restores the scroll by itself, the menu and
   the video view are <dialog>s (Escape closes them, the focus comes back). What is left:
   - the menu: open, close, and a link to the page you are on closes it and goes to its section;
   - Close (data-wf-back): back to the last page, at the place it was left (WireframeLayout's head script), else the home;
   - the filters: keep what carries the chosen group, the address keeps it (?group=), read again at load;
   - the video view: filled from the card that plays it;
   - a copy of a fact; a choice picked from the address (?service=events);
   - a form: it sends nothing; its confirmation shows in its own place (?sent=<its name> shows it at load), or its
     button leads to its `to`;
   - the toast (WfToast): a link that leaves the site is never followed, a button or a form with nothing behind it
     does nothing, and one line at the foot of the screen says so;
   - Media (OP System's island sets data-op-media on the page; ?media=1 and ?media=0 outside it): each picture's place
     shows its real picture or its film's poster (WfVisual, src/data/wf-media.json), one with none says « Missing ». */
import { onPage } from "@/utils/page";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** A change of the page in a fade, where the browser can and motion is welcome. */
const fade = (change: () => void) => {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => unknown;
  };
  if (doc.startViewTransition && !calm()) doc.startViewTransition(change);
  else change();
};
const dialog = (id: string) =>
  document.getElementById(id) as HTMLDialogElement | null;
const samePage = (url: URL) =>
  url.origin === location.origin &&
  url.pathname.replace(/\/$/, "") === location.pathname.replace(/\/$/, "");

/* Media (WfVisual): a place's picture, its film's poster and its film */
const mediaOn = () => document.documentElement.hasAttribute("data-op-media");
const vimeo = (url: string) =>
  /vimeo\.com\/(?:video\/)?(\d+)/.exec(url)?.[1] ?? "";
const PLAY =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6l8-4.8z"/></svg>';
function clearVisual(v: HTMLElement) {
  v.querySelectorAll(".wf-visual-media, .wf-visual-play").forEach((el) =>
    el.remove(),
  );
  v.classList.remove("has-media", "is-missing");
  const words = v.querySelector("span");
  if (words) words.textContent = v.dataset.wfVisual ?? "";
}
/** A file of the site (« /wf/media/… ») from where the wireframes really are: under a proxy's path in OP System. */
const rooted = (src: string) => {
  if (!src.startsWith("/") || src.startsWith("//")) return src;
  const at = location.pathname.lastIndexOf("/wf");
  return at > 0 ? location.pathname.slice(0, at) + src : src;
};
function picture(v: HTMLElement, src: string) {
  const img = document.createElement("img");
  img.className = "wf-visual-media";
  img.alt = "";
  img.decoding = "async";
  img.loading = "lazy";
  img.src = rooted(src);
  v.prepend(img);
}
/** A Vimeo film's poster, asked of Vimeo once per visit. */
async function posterOf(id: string): Promise<string> {
  const key = `wf-poster:${id}`;
  try {
    const kept = sessionStorage.getItem(key);
    if (kept !== null) return kept;
  } catch {}
  let src = "";
  try {
    const r = await fetch(
      `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${id}`)}&width=1280`,
    );
    if (r.ok)
      src = String(
        ((await r.json()) as { thumbnail_url?: string }).thumbnail_url ?? "",
      );
  } catch {
    src = "";
  }
  try {
    sessionStorage.setItem(key, src);
  } catch {}
  return src;
}
function fillVisual(v: HTMLElement) {
  if (v.classList.contains("has-media") || v.classList.contains("is-missing"))
    return;
  const { wfImage: image, wfVideo: video, wfPoster: poster } = v.dataset;
  const words = v.querySelector("span");
  if (!image && !video) {
    v.classList.add("is-missing");
    if (words) words.textContent = v.dataset.wfMissing ?? "Missing";
    return;
  }
  v.classList.add("has-media");
  if (!video) return picture(v, image!);
  const id = vimeo(video);
  if (poster || image) picture(v, (poster || image)!);
  else if (id)
    void posterOf(id).then(
      (src) =>
        src &&
        v.classList.contains("has-media") &&
        !v.querySelector(".wf-visual-media") &&
        picture(v, src),
    );
  else {
    // a video file: its first frame is its poster
    const film = document.createElement("video");
    film.className = "wf-visual-media";
    film.muted = true;
    film.playsInline = true;
    film.preload = "metadata";
    film.src = rooted(video);
    v.prepend(film);
  }
  const play = document.createElement("button");
  play.type = "button";
  play.className = "wf-visual-play";
  play.setAttribute("aria-label", v.dataset.wfPlayWord ?? "Play");
  play.innerHTML = PLAY;
  v.append(play);
}
function playVisual(v: HTMLElement) {
  const video = v.dataset.wfVideo ?? "";
  const id = vimeo(video);
  v.querySelectorAll(".wf-visual-media, .wf-visual-play").forEach((el) =>
    el.remove(),
  );
  if (id) {
    const frame = document.createElement("iframe");
    frame.className = "wf-visual-media";
    frame.allow = "autoplay; fullscreen; picture-in-picture";
    frame.title = v.dataset.wfVisual ?? "";
    frame.src = `https://player.vimeo.com/video/${id}?autoplay=1`;
    v.prepend(frame);
  } else {
    const film = document.createElement("video");
    film.className = "wf-visual-media";
    film.controls = true;
    film.autoplay = true;
    film.playsInline = true;
    film.src = rooted(video);
    v.prepend(film);
  }
}

onPage((signal) => {
  const menu = dialog("wf-menu");
  const player = dialog("wf-player");
  const on = (type: string, handler: (e: Event) => void) =>
    document.addEventListener(type, handler, { signal });

  // the toast: one line at the foot of the screen, over the menu and the video view too (shown again, it comes back
  // on top of the top layer), gone by itself after --wf-toast
  const toast = document.getElementById("wf-toast");
  let toastTimer = 0;
  const say = (kind: "outside" | "nothing", host = "") => {
    if (!toast) return;
    toast.textContent = (
      toast.dataset[kind === "outside" ? "wfOutside" : "wfNothing"] ?? ""
    ).replace("{host}", host);
    try {
      if (toast.matches(":popover-open")) toast.hidePopover();
      toast.showPopover();
    } catch {
      return;
    }
    clearTimeout(toastTimer);
    // the browser gives a time back in seconds or in milliseconds
    const time = getComputedStyle(toast).getPropertyValue("--wf-toast").trim();
    const stay = (parseFloat(time) || 0) * (time.endsWith("ms") ? 1 : 1000);
    toastTimer = window.setTimeout(() => {
      try {
        toast.hidePopover();
      } catch {}
    }, stay);
  };
  signal.addEventListener("abort", () => clearTimeout(toastTimer));
  // a form's confirmation, in the form's own place
  const showSent = (form: HTMLFormElement) => {
    const sent = form.querySelector<HTMLElement>("[data-wf-sent]");
    if (!sent) return false;
    form.classList.add("is-sent");
    sent.hidden = false;
    return true;
  };

  on("click", (e) => {
    const at = e.target instanceof Element ? e.target : null;
    if (!at) return;

    // a link that leaves the site (Order Now, a social network) is never followed: the toast says where it goes.
    // While OP System's Edit or Comment picks on the page, the press is theirs
    const out = at.closest<HTMLAnchorElement>("a[href]");
    if (
      out &&
      /^https?:$/.test(out.protocol) &&
      out.origin !== location.origin
    ) {
      e.preventDefault();
      if (!document.documentElement.hasAttribute("data-op-pick"))
        say("outside", out.hostname.replace(/^www\./, ""));
      return;
    }
    // a button with nothing behind it yet
    if (at.closest("[data-wf-nothing]")) return say("nothing");

    // the menu
    if (at.closest("[data-wf-menu-open]")) return menu?.showModal();
    if (at.closest("[data-wf-menu-close]")) return menu?.close();
    const inMenu = at.closest<HTMLAnchorElement>("a[data-wf-menu-link]");
    if (inMenu) {
      const url = new URL(inMenu.href);
      if (!samePage(url)) return;
      e.preventDefault();
      menu?.close();
      const target = url.hash
        ? document.getElementById(decodeURIComponent(url.hash.slice(1)))
        : null;
      history.pushState(null, "", url.hash || url.pathname);
      if (target)
        target.scrollIntoView({
          behavior: calm() ? "auto" : "smooth",
          block: "start",
        });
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
      let film: { title?: string; kind?: string; by?: string; byTo?: string } =
        {};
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
      // Media on: the view plays the card's own film
      const seen = play.querySelector<HTMLElement>(".wf-visual");
      const screen = player.querySelector<HTMLElement>("[data-wf-play-visual]");
      if (screen) {
        clearVisual(screen);
        for (const k of ["wfImage", "wfVideo", "wfPoster"]) {
          if (seen?.dataset[k]) screen.dataset[k] = seen.dataset[k];
          else delete screen.dataset[k];
        }
        if (mediaOn()) fillVisual(screen);
      }
      set("title", film.title);
      set("kind", film.kind);
      const by = set("by", film.by) as HTMLAnchorElement | null;
      if (by) by.href = film.byTo || "/wf/";
      player.showModal();
      return;
    }
    if (at.closest("[data-wf-player-close]")) player?.close();

    // a film's poster, outside a link: it plays in its place
    const start = at.closest<HTMLElement>(".wf-visual-play");
    const frame = start?.closest<HTMLElement>(".wf-visual");
    if (start && frame && !start.closest("a")) playVisual(frame);
  });
  // the video view closed: its film stops
  player?.addEventListener(
    "close",
    () => {
      const screen = player.querySelector<HTMLElement>("[data-wf-play-visual]");
      if (screen && mediaOn()) {
        clearVisual(screen);
        fillVisual(screen);
      }
    },
    { signal },
  );

  const params = new URLSearchParams(location.search);
  // Media: on, each place takes its picture or its film's poster; off, the grey place and its words come back
  try {
    if (params.has("media"))
      sessionStorage.setItem(
        "wf-media",
        params.get("media") === "0" ? "0" : "1",
      );
    if (sessionStorage.getItem("wf-media") === "1")
      document.documentElement.setAttribute("data-op-media", "");
  } catch {}
  const drawMedia = () =>
    document
      .querySelectorAll<HTMLElement>(".wf-visual")
      .forEach((v) => (mediaOn() ? fillVisual(v) : clearVisual(v)));
  const watch = new MutationObserver(drawMedia);
  watch.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-op-media"],
  });
  signal.addEventListener("abort", () => watch.disconnect());
  drawMedia();

  // a form shows what is asked and sends nothing: its confirmation takes its place (Sam, Dec 16), or its button leads
  // to its `to` (the cart's drawer), or the toast says nothing happens
  on("submit", (e) => {
    const form = (e.target as Element | null)?.closest<HTMLFormElement>(
      "[data-wf-form]",
    );
    if (!form) return;
    e.preventDefault();
    if (form.querySelector("[data-wf-sent]")) return fade(() => showSent(form));
    const to = form.dataset.wfTo;
    if (to) location.assign(rooted(to));
    else say("nothing");
  });
  // ?sent=<a form's name>: its confirmation at once (to show it, to comment on it)
  const sentAt = params.get("sent");
  if (sentAt)
    document
      .querySelectorAll<HTMLFormElement>("[data-wf-form]")
      .forEach((form) => {
        if (form.dataset.wfForm === sentAt) showSent(form);
      });

  // the filters: what carries the group stays, under the filters
  const show = (group: string) => {
    document.querySelectorAll<HTMLElement>("[data-wf-group]").forEach((el) => {
      const groups = (el.dataset.wfGroup ?? "").split(/\s+/);
      el.hidden = !!group && !groups.includes(group);
    });
    document
      .querySelectorAll<HTMLAnchorElement>("[data-wf-filter]")
      .forEach((f) => {
        const on = (f.dataset.wfFilter ?? "") === group;
        f.classList.toggle("is-line", !on);
        f.setAttribute("aria-pressed", on ? "true" : "false");
      });
  };
  if (document.querySelector("[data-wf-filters]"))
    show(params.get("group") ?? "");

  // a choice picked from the address: ?service=events
  document
    .querySelectorAll<HTMLFormElement>("[data-wf-form]")
    .forEach((form) => {
      for (const [name, value] of params) {
        const input = [
          ...form.querySelectorAll<HTMLInputElement>("input[type=radio]"),
        ].find((i) => i.name === name && i.value === value);
        if (input) input.checked = true;
      }
    });
});
