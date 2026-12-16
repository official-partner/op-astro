/* The shape of a wireframe (docs/wireframes.md): a page is src/data/wf/<page>.json, `{ "items": [ section, … ] }`,
   each section one of the types below, told by its `type`; the map of every page is src/data/wf/site.json. The build
   checks each page against these schemas and stops on one that does not follow them, saying which file and where.
   Every object is strict: a key the kit does not know (a style, a class) is refused.

   `pending` says the state of a field that is not final, on the object that holds the field: its key is the field's
   name (`title`), or `<name>.<n>` for the nth text of a list (`text.1`). `proposed`: we wrote or reshaped it (a dotted
   underline). `decide`: the deck leaves it open, its candidates in the deck's words (dotted too). `write`: the client
   writes it, lorem until then (the orange ground). A final field is not in it. Edit takes a field out of it when
   someone changes the text. */
import { z } from "astro/zod";

export const STATES = ["proposed", "write", "decide"] as const;
export type State = (typeof STATES)[number];
export const pending = z.record(z.string(), z.enum(STATES));
export type Pending = z.infer<typeof pending>;

/** An id: lowercase letters, digits and hyphens, its own in its list (what Edit names, what an anchor reaches). */
export const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "an id is lowercase letters, digits and hyphens");
/** Where a button or a link goes: a page (/wf/about), a section (#services, /wf/#events), a fact (@email, @phone),
 *  back (Close: where you came from), or an outside address (https://…). */
export const to = z.string().regex(/^(\/wf(\/|$|\?|#)|#[a-z0-9-]+$|@[a-zA-Z]+$|back$|https:\/\/|mailto:|tel:)/, "a link goes to /wf/…, #section, @fact, back or https://…");

export const button = z
  .object({
    text: z.string(),
    to: to.optional(),
    /** the outlined button (the full one is the default) */
    line: z.boolean().optional(),
    /** a fact to copy to the clipboard (@email) */
    copy: z.string().optional(),
    pending: pending.optional(),
  })
  .strict();
export type Button = z.infer<typeof button>;

export const link = z.object({ text: z.string(), to, pending: pending.optional() }).strict();
export type Link = z.infer<typeof link>;

/** What the video view shows of a film: its title, its kind, who directed it (and their page). */
export const play = z
  .object({ title: z.string(), kind: z.string().optional(), by: z.string().optional(), byTo: to.optional() })
  .strict();
export type Play = z.infer<typeof play>;

export const card = z
  .object({
    id,
    /** what the picture will show (« Visual », « Portrait »): no picture when it is left out */
    visual: z.string().optional(),
    /** the picture or the film shown there with Media on: a key of src/data/wf-media.json (« work/{slug} ») */
    media: z.string().optional(),
    /** the picture's frame: wide (16:9, the default), tall (4:5), square */
    shape: z.enum(["wide", "tall", "square"]).optional(),
    /** a small word above the name (« 01 », « Previous ») */
    label: z.string().optional(),
    name: z.string().optional(),
    /** a small line under the name (a title, a kind) */
    sub: z.string().optional(),
    /** a line in the quiet colour (a role, a specialty) */
    quiet: z.string().optional(),
    /** a line in the ink (a project's one line) */
    text: z.string().optional(),
    link: link.optional(),
    button: button.optional(),
    /** the whole card leads there (a director's page) */
    to: to.optional(),
    /** the card opens the video view (a film) */
    play: play.optional(),
    /** the filters' groups it belongs to */
    groups: z.array(z.string()).optional(),
    pending: pending.optional(),
  })
  .strict();
export type Card = z.infer<typeof card>;

export const row = z.object({ id, label: z.string(), value: z.string(), pending: pending.optional() }).strict();
export type Row = z.infer<typeof row>;

/** A logo or a badge: its tile says what goes there; a badge may carry a card's lines under it. */
export const tile = z
  .object({
    id,
    text: z.string(),
    label: z.string().optional(),
    name: z.string().optional(),
    quiet: z.string().optional(),
    pending: pending.optional(),
  })
  .strict();
export type Tile = z.infer<typeof tile>;

export const quote = z
  .object({ id, quote: z.string(), name: z.string().optional(), role: z.string().optional(), pending: pending.optional() })
  .strict();
export type Quote = z.infer<typeof quote>;

export const stat = z.object({ id, value: z.string(), label: z.string(), pending: pending.optional() }).strict();
export type Stat = z.infer<typeof stat>;

export const tag = z.object({ id, text: z.string(), pending: pending.optional() }).strict();
export type Tag = z.infer<typeof tag>;

/** A filter: its words and the group it keeps (none: all). */
export const filter = z.object({ id, text: z.string(), group: z.string().optional(), pending: pending.optional() }).strict();
export type Filter = z.infer<typeof filter>;

/** A field of a form: what it asks; a choice offers its options (one is picked from ?<name>= in the address). */
export const field = z
  .object({
    id,
    label: z.string(),
    kind: z.enum(["text", "email", "phone", "date", "area", "choice"]),
    options: z.array(z.object({ id, text: z.string(), pending: pending.optional() }).strict()).optional(),
    /** half the form's width on a computer (two fields side by side) */
    half: z.boolean().optional(),
    pending: pending.optional(),
  })
  .strict();
export type Field = z.infer<typeof field>;

/** What a form shows in its own place once it is sent (Sam, Dec 16: « ça switch pour montrer la réception »): a line in
 *  strong, paragraphs, buttons. Never a page or a popup of its own. */
export const sent = z
  .object({ title: z.string().optional(), text: z.array(z.string()).optional(), buttons: z.array(button).optional(), pending: pending.optional() })
  .strict();
export type Sent = z.infer<typeof sent>;

/* Every section: its head on top (a label, the title, paragraphs, buttons, filters), its content under it. */
const head = {
  id,
  /** the team's own name for it: never on the page */
  name: z.string().optional(),
  hidden: z.boolean().optional(),
  label: z.string().optional(),
  title: z.string().optional(),
  text: z.array(z.string()).optional(),
  buttons: z.array(button).optional(),
  /** filters for the page's groups (?group= in the address) */
  filters: z.array(filter).optional(),
  /** the filters' group this section belongs to */
  group: z.string().optional(),
  pending: pending.optional(),
};
/** A grid's columns on a computer (a phone has one, a tablet two). */
const columns = z.number().int().min(1).max(7).optional();
/** A list of a collection's items: the rule's name in src/data/lists.json, read with listed(), each item made a card
 *  by `card` (texts with {field}: docs/wireframes.md, Collections). */
const fromList = { list: z.string().optional(), card: z.record(z.string(), z.unknown()).optional() };

export const section = z.discriminatedUnion("type", [
  z.object({ type: z.literal("opening"), ...head, visual: z.string().optional(), media: z.string().optional(), shape: z.enum(["full", "wide", "tall"]).optional() }).strict(),
  z.object({ type: z.literal("text"), ...head }).strict(),
  z.object({ type: z.literal("index"), ...head, columns, items: z.array(card).optional(), ...fromList }).strict(),
  z.object({ type: z.literal("work"), ...head, columns, items: z.array(card).optional(), ...fromList }).strict(),
  z.object({ type: z.literal("people"), ...head, columns, items: z.array(card).optional(), ...fromList }).strict(),
  z.object({ type: z.literal("tiles"), ...head, columns, logos: z.boolean().optional(), items: z.array(tile) }).strict(),
  z.object({ type: z.literal("quotes"), ...head, columns, items: z.array(quote) }).strict(),
  z.object({ type: z.literal("contact"), ...head, rows: z.array(row).optional() }).strict(),
  z.object({ type: z.literal("pager"), ...head, items: z.array(card), neighbours: z.object({ by: z.string().optional() }).strict().optional() }).strict(),
  z.object({ type: z.literal("stats"), ...head, columns, items: z.array(stat), rows: z.array(row).optional() }).strict(),
  z.object({ type: z.literal("details"), ...head, rows: z.array(row) }).strict(),
  z.object({ type: z.literal("tags"), ...head, items: z.array(tag) }).strict(),
  /* `sent`: the form's confirmation, shown in the form's own place once its button is pressed (Sam, Dec 16), never a
     page of its own. `to`: a button that leads elsewhere instead (Add to cart: the cart's drawer). Neither: the form
     sends nothing, and says so */
  z.object({ type: z.literal("form"), ...head, fields: z.array(field), submit: z.string(), sent: sent.optional(), to: to.optional(), rows: z.array(row).optional() }).strict(),
]);
export type Section = z.infer<typeof section>;
export type SectionType = Section["type"];
export const TYPES: SectionType[] = ["opening", "text", "index", "work", "people", "tiles", "quotes", "contact", "pager", "stats", "details", "tags", "form"];

export const page = z.looseObject({ items: z.array(section) });

/* The map: src/data/wf/site.json */
const navLink = z.object({ id, text: z.string(), to: to.optional(), pending: pending.optional() }).strict();
export type NavLink = z.infer<typeof navLink>;
/** a group of links; `span` its columns of the site's grid in the foot, on a computer (2 by default) */
const linkGroup = z.object({ id, label: z.string().optional(), links: z.array(navLink), span: z.number().int().min(1).max(12).optional(), pending: pending.optional() }).strict();
export const site = z
  .object({
    /** the wireframes' language: the interface words follow it */
    lang: z.string(),
    /** what the bar's logo place says */
    logo: z.string(),
    /** one place per fact: a text or a link elsewhere names it @<key> */
    facts: z.record(z.string(), z.string()),
    /** the interface's words in the site's language (the kit's English ones by default) */
    words: z.record(z.string(), z.string()).optional(),
    /** the bar's full button (Start a project) */
    nav: z.object({ button: button.optional() }).strict().optional(),
    /** a line over the bar on every page with the site's bar (a promotion the client turns on and off): its words and
     *  a link; left out, no banner */
    banner: z.object({ text: z.string(), link: link.optional(), pending: pending.optional() }).strict().optional(),
    pages: z.array(
      z
        .object({
          id,
          /** the address under /wf/ ("" for the home) */
          path: z.string().regex(/^([a-z0-9-]+(\/[a-z0-9-]+)*)?$/),
          title: z.string(),
          /** an option of another page: that page's id (the team keeps one) */
          option: z.string().optional(),
          /** the bar: the site's (logo, button, Menu), or Logo and Close for a short stop (Contact) */
          bar: z.enum(["site", "close"]).optional(),
          footer: z.boolean().optional(),
          /** its folder in OP System's list of wireframes (« Shop »): the pages of one part of the site kept together,
           *  each under its own short name; its address does not change */
          folder: z.string().max(40).optional(),
          /** the bar's full button on this page, in place of the map's `nav.button` (a shop's Cart) */
          button: button.optional(),
        })
        .strict(),
    ),
    /** a collection's template: one page per item, /wf/<path>/<slug> */
    templates: z
      .array(
        z
          .object({
            id,
            collection: z.string(),
            path: z.string().regex(/^[a-z0-9-]+(\/[a-z0-9-]+)*$/),
            /** the page's title, with {field} */
            title: z.string(),
            bar: z.enum(["site", "close"]).optional(),
            footer: z.boolean().optional(),
            /** the bar's full button on its items' pages, in place of the map's `nav.button` */
            button: button.optional(),
          })
          .strict(),
      )
      .optional(),
    /** how a collection's item is made a card when a section lists it (a section's own `card` wins) */
    cards: z.record(z.string(), z.record(z.string(), z.unknown())).optional(),
    menu: z.object({ groups: z.array(linkGroup), line: z.array(navLink).optional() }).strict(),
    footer: z
      .object({
        brand: z.array(z.string()).optional(),
        columns: z.array(linkGroup),
        note: z.string().optional(),
        /** a signup on every page's foot (a newsletter): its title, its lines, the email's label and the button */
        signup: z
          .object({
            title: z.string().optional(),
            text: z.array(z.string()).optional(),
            label: z.string(),
            submit: z.string(),
            /** what the signup shows in its place once the email is sent (its thank-you) */
            sent: sent.optional(),
            pending: pending.optional(),
          })
          .strict()
          .optional(),
      })
      .strict(),
  })
  .strict();
export type Site = z.infer<typeof site>;
export type PageEntry = Site["pages"][number];
export type TemplateEntry = NonNullable<Site["templates"]>[number];

/** The issues of a parse as one line each: the file, the path, the message. */
export function said(file: string, error: z.ZodError): string {
  return error.issues
    .slice(0, 6)
    .map((i) => `${file}: ${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("\n");
}

/** The wireframes' real pictures and films (src/data/wf-media.json), shown only with Media on (OP System's island; the
 *  address's ?media=1): a key (« work/fil-la », « home/reel ») and what it shows. A picture is a file of public/ or an
 *  address; a film is a Vimeo page or a video file, its poster read from Vimeo when none is given. */
export const mediaItem = z.object({ image: z.string().optional(), video: z.string().optional(), poster: z.string().optional() }).strict();
export const mediaFile = z.record(z.string(), mediaItem);
export type MediaItem = z.infer<typeof mediaItem>;
