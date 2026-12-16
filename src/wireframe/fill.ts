/* Texts that name something else (docs/wireframes.md): a fact of the map (@email), or a field of a collection's item
   ({client}) on a template's page and in a card made from an item. Nothing of Astro here. */
import type { Pending, State } from "./schema";

type Ctx = Record<string, unknown>;
const RANK: Record<State, number> = { proposed: 1, decide: 2, write: 3 };
/** The stronger of two states: what the client must write wins over what they decide, over what we propose. */
export const stronger = (a?: State, b?: State): State | undefined => (!a ? b : !b ? a : RANK[a] >= RANK[b] ? a : b);

/** A text's state, from the `pending` of the object that holds it (`key`, or `key.n` for the nth of a list). */
export const stateOf = (holder: { pending?: Pending } | undefined, key: string): State | undefined => holder?.pending?.[key];

/** The words of a fact (`@email`), or the text as it is. */
export function fact(text: string | undefined, facts: Record<string, string>): string {
  if (!text) return "";
  const m = /^@([a-zA-Z]+)$/.exec(text);
  return m && facts[m[1]] !== undefined ? facts[m[1]] : text;
}

/** An address as a link: a fact's (mailto:, tel:), back (Close: /wf/ when nothing is behind), or as written. */
export function href(to: string | undefined, facts: Record<string, string>): string | undefined {
  if (!to) return undefined;
  if (to === "back") return "/wf/";
  const m = /^@([a-zA-Z]+)$/.exec(to);
  if (!m) return to;
  const value = facts[m[1]] ?? "";
  // an outside address kept as a fact (a social network's page): as written, even with an @ in it (tiktok.com/@name)
  if (/^https?:\/\//.test(value)) return value;
  if (/@/.test(value)) return `mailto:${value}`;
  if (/^[\d\s().+-]{7,}$/.test(value)) return `tel:${value.replace(/[^\d+]/g, "")}`;
  return value;
}

export const slug = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const REF = /\{([a-zA-Z0-9_.]+)(\|slug)?\}/g;
const get = (ctx: Ctx, path: string): unknown =>
  path.split(".").reduce<unknown>((at, key) => (at && typeof at === "object" ? (at as Ctx)[key] : undefined), ctx);
const empty = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);
// a field's state, from the item that holds it (`next.client`: the next item's `pending`)
const stateAt = (ctx: Ctx, path: string): State | undefined => {
  const parts = path.split(".");
  const key = parts.pop()!;
  const holder = parts.length ? get(ctx, parts.join(".")) : ctx;
  return (holder as { pending?: Pending } | undefined)?.pending?.[key];
};

/** A text with {field}: each part between « · » keeps only when its fields are there, so « {client} · via
 *  {agency} » drops « via » for a project with no agency. Its state is the strongest of its fields'. */
export function fillText(text: string, ctx: Ctx): { value: string; state?: State } {
  let state: State | undefined;
  const parts = text.split(" · ").flatMap((part) => {
    const refs = [...part.matchAll(REF)];
    if (!refs.length) return [part];
    if (refs.some((r) => empty(get(ctx, r[1])))) return [];
    for (const r of refs) state = stronger(state, stateAt(ctx, r[1]));
    return [part.replace(REF, (_, p: string, f?: string) => (f ? slugOf(get(ctx, p)) : String(get(ctx, p))))];
  });
  return { value: parts.join(" · "), state };
}
const slugOf = (v: unknown) => slug(String(v ?? ""));

/** A whole value with {field} in it: a text, a list, an object (its `pending` made from its fields'), a choice
 *  (`{ "if": "reel", "then": "Reel", "else": "Portrait" }`), or a list of the item's own (`"{projects}"`, its rows). */
export function fill(value: unknown, ctx: Ctx): unknown {
  if (typeof value === "string") {
    const whole = /^\{([a-zA-Z0-9_.]+)\}$/.exec(value);
    if (whole) {
      const v = get(ctx, whole[1]);
      if (Array.isArray(v)) return v;
    }
    return fillText(value, ctx).value;
  }
  if (Array.isArray(value)) return value.map((v) => fill(v, ctx));
  if (value && typeof value === "object") return fillObject(value as Ctx, ctx);
  return value;
}

export function fillObject(object: Ctx, ctx: Ctx): Ctx {
  if ("if" in object && ("then" in object || "else" in object) && Object.keys(object).every((k) => ["if", "then", "else"].includes(k))) {
    const chosen = get(ctx, String(object.if)) ? object.then : object.else;
    return fill(chosen, ctx) as Ctx;
  }
  const out: Ctx = {};
  const pending: Pending = { ...((object.pending as Pending | undefined) ?? {}) };
  for (const [key, v] of Object.entries(object)) {
    if (key === "pending" || key === "card") {
      if (key === "card") out.card = v;
      continue;
    }
    if (typeof v === "string") {
      const whole = /^\{([a-zA-Z0-9_.]+)\}$/.exec(v);
      const list = whole ? get(ctx, whole[1]) : undefined;
      if (Array.isArray(list)) {
        out[key] = list;
        continue;
      }
      const paragraphs = key === "text" && "type" in object; // a section's text is a list of paragraphs, a card's one line
      if (typeof list === "string" && paragraphs && list.includes("\n")) {
        // a field of paragraphs given to a list of paragraphs: one text each
        const state = stateAt(ctx, whole![1]);
        const each = list.split(/\n+/).map((p) => p.trim()).filter(Boolean);
        out[key] = each;
        if (state) each.forEach((_, i) => (pending[`text.${i}`] = state));
        continue;
      }
      const { value, state } = fillText(v, ctx);
      if (value === "" && v !== "") continue;
      out[key] = paragraphs ? [value] : value;
      if (state) pending[paragraphs ? "text.0" : key] = state;
      continue;
    }
    if (Array.isArray(v) && v.every((x) => typeof x === "string")) {
      const texts: string[] = [];
      v.forEach((t: string) => {
        const { value, state } = fillText(t, ctx);
        if (value === "" && t !== "") return;
        if (state) pending[`${key}.${texts.length}`] = state;
        texts.push(value);
      });
      out[key] = texts;
      continue;
    }
    const filled = fill(v, ctx);
    if (filled !== undefined && filled !== "") out[key] = filled;
  }
  if (Object.keys(pending).length) out.pending = pending;
  return out;
}

/** An item, as a template's texts read it: its fields, its slug, its own `pending`. */
export const itemCtx = (item: { id: string; data: Record<string, unknown> }): Ctx => ({ ...item.data, slug: item.id });

/** The cards of a list of rows or items: each through the mapping, with the row's fields over the page's. An id of
 *  its own for each (the row's, the item's slug, else its place). */
export function cardsOf(rows: unknown[], mapping: Ctx, ctx: Ctx): Ctx[] {
  return rows.map((row, i) => {
    const own = row && typeof row === "object" ? (row as Ctx) : { value: row };
    const card = fillObject(mapping, { ...ctx, ...own });
    const id = typeof own.slug === "string" ? own.slug : typeof own.id === "string" ? own.id : `item-${i + 1}`;
    return { id, ...card };
  });
}
