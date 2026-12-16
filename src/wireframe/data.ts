/* The wireframes' data (docs/wireframes.md): the map (src/data/wf/site.json), each page's file (src/data/wf/<id>.json),
   a collection's template, read and checked here. One route (src/pages/wf/[...page].astro) asks `resolve` for the page
   at an address and draws what it gives. The build stops on a file that does not follow src/wireframe/schema.ts. */
import type { CollectionKey } from "astro:content";
import { getItems } from "@/utils/content";
import { listed, ruleOf } from "@/utils/lists";
import { cardsOf, fillObject, itemCtx } from "./fill";
import mediaData from "@/data/wf-media.json";
import { mediaFile, type MediaItem } from "./schema";
import { page as pageSchema, section as sectionSchema, site as siteSchema, said, type Button, type PageEntry, type Section, type Site, type TemplateEntry } from "./schema";

declare const __OP_WIREFRAMES__: boolean;
/** Whether this build has the wireframes: every build but the live site's (main, op.config.json live). */
export const BUILT: boolean = typeof __OP_WIREFRAMES__ === "undefined" ? true : __OP_WIREFRAMES__;

const DIR = "/src/data/wf/";
const files = import.meta.glob<unknown>("/src/data/wf/*.json", { eager: true, import: "default" });
const fileOf = (id: string) => `src/data/wf/${id}.json`;

const read = siteSchema.safeParse(files[`${DIR}site.json`]);
if (!read.success) throw new Error(said(fileOf("site"), read.error));
/** The map: pages, their order, options, templates, the menu, the footer, the facts and the interface's words. */
export const site: Site = read.data;

/** The interface's words, in the site's language: the map's own over the kit's English ones. */
export const words: Record<string, string> = {
  menu: "Menu",
  close: "Close",
  copied: "Copied",
  send: "Send",
  all: "All",
  video: "Video",
  missing: "Missing",
  play: "Play",
  // the toast: a link that leaves the site ({host} its address's name), a button or a form with nothing behind it
  outside: "This link leaves the site: {host}",
  nothing: "Nothing happens here in the wireframes.",
  ...(site.words ?? {}),
};

const mediaRead = mediaFile.safeParse(mediaData);
if (!mediaRead.success) throw new Error(said("src/data/wf-media.json", mediaRead.error));
/** What a picture's place shows with Media on: its key's entry of src/data/wf-media.json, when it has one. */
export const mediaOf = (key?: string): MediaItem | undefined => {
  const m = key ? mediaRead.data[key] : undefined;
  return m && (m.image || m.video) ? m : undefined;
};
export const facts = site.facts;

export type Resolved = {
  /** the data file's id (the page's, or the template's) */
  id: string;
  kind: "page" | "item" | "kit";
  title: string;
  bar: "site" | "close";
  footer: boolean;
  sections: Section[];
  /** the file the sections come from: what OP's Edit writes in */
  source: string;
  option?: string;
  template?: { id: string; collection: string; item: string };
  /** the bar's full button on this page, in place of the map's (a shop's Cart) */
  button?: Button;
  /** its folder in OP System's list of wireframes */
  folder?: string;
};

/** The sections of a data file as written, each checked. */
function sectionsOf(id: string): Section[] {
  const data = files[`${DIR}${id}.json`];
  if (data === undefined) throw new Error(`${fileOf(id)}: no such file (src/data/wf/site.json names it)`);
  const parsed = pageSchema.safeParse(data);
  if (!parsed.success) throw new Error(said(fileOf(id), parsed.error));
  return parsed.data.items;
}

/* A template's file is checked once each item has filled it */
function rawOf(id: string): Record<string, unknown>[] {
  const data = files[`${DIR}${id}.json`] as { items?: unknown } | undefined;
  if (!data || !Array.isArray(data.items)) throw new Error(`${fileOf(id)}: { "items": [ … ] } expected`);
  return data.items as Record<string, unknown>[];
}

type AnyItem = { id: string; data: Record<string, unknown> };
const itemsOf = async (collection: string): Promise<AnyItem[]> =>
  (await getItems(collection as CollectionKey)) as unknown as AnyItem[];

/** A list of a collection's items made cards: by its rule (src/data/lists.json), each item through the section's
 *  `card`, else the map's `cards.<collection>`. */
async function cardsFromList(s: Record<string, unknown>, ctx: Record<string, unknown>, self?: string) {
  const name = String(s.list);
  const collection = ruleOf(name).collection;
  const mapping = (s.card as Record<string, unknown> | undefined) ?? site.cards?.[collection];
  if (!mapping) throw new Error(`src/data/wf: the list « ${name} » has no card (a section's card, or the map's cards.${collection})`);
  const items = (await listed(name, self)) as unknown as AnyItem[];
  return cardsOf(
    items.map((it) => itemCtx(it)),
    mapping,
    ctx,
  );
}

const LISTS = new Set(["index", "work", "people", "tiles", "quotes", "stats", "tags", "pager"]);
/** A section with nothing in it is left out (a project with no numbers has no numbers section). */
function shown(s: Section): boolean {
  if (s.hidden) return false;
  const rows = "rows" in s && Array.isArray(s.rows) && s.rows.length > 0;
  if (LISTS.has(s.type) && "items" in s && Array.isArray(s.items) && !s.items.length && !("list" in s && s.list) && !rows) return false;
  if (s.type === "details" && !s.rows.length) return false;
  if (["opening", "text"].includes(s.type) && !s.title && !s.text?.length && !("visual" in s && s.visual) && !s.label) return false;
  return true;
}

/** Each section ready to draw: a list of a collection's items made cards, then checked. */
async function ready(raw: Record<string, unknown>[], file: string, ctx: Record<string, unknown>, self?: string, all?: AnyItem[]): Promise<Section[]> {
  const out: Section[] = [];
  for (const [i, s0] of raw.entries()) {
    let local = ctx;
    // a pager on an item's page: the items before and after it (among those that share `by`), the last one leading
    // back to the first
    const near = (s0 as { neighbours?: { by?: string } }).neighbours;
    if (near && all && self) {
      const by = near.by;
      const here = all.find((it) => it.id === self);
      const same = all.filter((it) => !by || (here && it.data[by] === here.data[by]));
      const at = same.findIndex((it) => it.id === self);
      if (same.length > 1 && at >= 0) {
        const previous = same[(at - 1 + same.length) % same.length];
        const next = same[(at + 1) % same.length];
        local = { ...ctx, previous: itemCtx(previous), next: itemCtx(next) };
      }
    }
    const s = (Object.keys(ctx).length ? fillObject(s0, local) : { ...s0 }) as Record<string, unknown>;
    // an item's own rows given to a list (« {projects} »): each row made a card by `card`
    if (typeof s0.items === "string" && Array.isArray(s.items) && s.card) {
      s.items = cardsOf(s.items, s.card as Record<string, unknown>, local);
    }
    // an item's own rows given whole (« "rows": "{credits}" »): each row's state from the item's `pending`
    // (`credits.2.value`), so a cell still to write shows it
    for (const key of ["items", "rows"]) {
      const whole = typeof s0[key] === "string" ? /^\{([a-zA-Z0-9_]+)\}$/.exec(s0[key] as string) : null;
      const own = (local.pending ?? {}) as Record<string, string>;
      if (whole && Array.isArray(s[key]) && !(key === "items" && s.card))
        s[key] = (s[key] as Record<string, unknown>[]).map((row, n) => {
          const states = Object.fromEntries(
            Object.entries(own).filter(([k]) => k.startsWith(`${whole[1]}.${n}.`)).map(([k, v]) => [k.slice(`${whole[1]}.${n}.`.length), v]),
          );
          return Object.keys(states).length ? { ...row, pending: { ...((row.pending as object) ?? {}), ...states } } : row;
        });
    }
    if (typeof s.list === "string") s.items = await cardsFromList(s, local, self);
    delete s.card;
    // what a template's item leaves empty goes: a row with no value, a quote with no words, a pager's card with no
    // neighbour (an item alone), a card with nothing in it
    const keep: Record<string, (x: Record<string, unknown>) => boolean> = {
      quotes: (x) => !!x.quote,
      stats: (x) => !!x.value && !!x.label,
      tiles: (x) => !!x.text,
      tags: (x) => !!x.text,
      pager: (x) => !!x.name,
    };
    // a list a template's item does not have (a project with no numbers) is an empty list: the section goes below
    if (LISTS.has(String(s.type)) && !Array.isArray(s.items) && typeof s.list !== "string") s.items = [];
    if (s.type === "details" && !Array.isArray(s.rows)) s.rows = [];
    const filled = (x: Record<string, unknown>) => !!(x.name || x.text || x.visual || x.label || x.quiet);
    if (Array.isArray(s.items)) s.items = (s.items as Record<string, unknown>[]).filter(keep[String(s.type)] ?? filled);
    if (Array.isArray(s.rows)) s.rows = (s.rows as Record<string, unknown>[]).filter((r) => r.label && r.value);
    const parsed = sectionSchema.safeParse(s);
    if (!parsed.success) throw new Error(said(`${file}: items.${i}`, parsed.error));
    if (shown(parsed.data)) out.push(parsed.data);
  }
  return out;
}

const pathOf = (p: string) => p.replace(/^\/+|\/+$/g, "");

/** Whether the map has a page or a template yet (the kit waits for the first) */
const hasPages = (): boolean => site.pages.length > 0 || (site.templates ?? []).length > 0;

/** Every address the wireframes have, under /wf/: the pages, each template's items, the kit. */
export async function addresses(): Promise<string[]> {
  if (!BUILT) return [];
  const out = site.pages.map((p) => pathOf(p.path));
  for (const t of site.templates ?? []) for (const it of await itemsOf(t.collection)) out.push(`${t.path}/${it.id}`);
  // the kit comes with the first page (Sam, Dec 2): a site with no wireframe yet shows none, so OP System offers to
  // make them
  if (hasPages()) out.push("kit");
  return out;
}

/** The page at an address under /wf/ ("" for the home), or null. */
export async function resolve(address: string): Promise<Resolved | null> {
  if (!BUILT) return null;
  const at = pathOf(address);
  if (at === "kit" && hasPages()) return { id: "kit", kind: "kit", title: "Kit", bar: "site", footer: true, sections: [], source: "" };
  const entry: PageEntry | undefined = site.pages.find((p) => pathOf(p.path) === at);
  if (entry) {
    const sections = await ready(sectionsOf(entry.id) as unknown as Record<string, unknown>[], fileOf(entry.id), {});
    return {
      id: entry.id,
      kind: "page",
      title: entry.title,
      bar: entry.bar ?? "site",
      footer: entry.footer ?? true,
      sections,
      source: fileOf(entry.id),
      ...(entry.option ? { option: entry.option } : {}),
      ...(entry.button ? { button: entry.button } : {}),
      ...(entry.folder ? { folder: entry.folder } : {}),
    };
  }
  const t: TemplateEntry | undefined = (site.templates ?? []).find((x) => at.startsWith(`${pathOf(x.path)}/`));
  if (!t) return null;
  const slug = at.slice(pathOf(t.path).length + 1);
  const all = await itemsOf(t.collection);
  const item = all.find((it) => it.id === slug);
  if (!item) return null;
  const ctx = itemCtx(item);
  const sections = await ready(rawOf(t.id), fileOf(t.id), ctx, item.id, all);
  const title = fillObject({ title: t.title }, ctx).title;
  return {
    id: t.id,
    kind: "item",
    title: typeof title === "string" && title ? title : item.id,
    bar: t.bar ?? "site",
    footer: t.footer ?? true,
    sections,
    source: fileOf(t.id),
    template: { id: t.id, collection: t.collection, item: item.id },
    ...(t.button ? { button: t.button } : {}),
  };
}

/** Every page of the map and of the templates, in the map's order: what the kit and wf-pending read. */
export const order = (): string[] => [...site.pages.map((p) => p.id), ...(site.templates ?? []).map((t) => t.id)];
