/* The site's words set by the rules of their language as the build reads them (OP's skill op-typo; Simon and Sam,
   Dec 15: « le site livré n'a aucune erreur typographique », « ça doit marcher avec du contenu Sanity… le moins de JS
   possible »). Plain JavaScript run at the build (and on the staging's server), never in the visitor's browser: the
   pages arrive set, with no script.

   The client writes as they write, in Sanity or in OP's Edit; what is stored stays theirs, and what the page shows is
   set: a no-break space where a line must not break, curly quotes and apostrophes, one ellipsis, and the punctuation
   and numbers of their language. src/utils/cms.ts and src/utils/content.ts give every text field of src/cms/model.mjs
   through it (typesetFields), the files' and Sanity's alike, so a site built from its files and one built from Sanity
   stay the same page for page. scripts/typo.mjs checks the built pages for what was typed in the code and so never
   went through it.

   It never rewrites a word, never touches a link, an id or a choice the code compares (the model's UNMARKED, and
   fields that are not text), never the inside of an HTML tag, and keeps Sanity's invisible marks (stega) whole. Set
   twice is set once (idempotent). What it cannot know is left to the team and the check: capitals without their
   accents, a dash that should be a comma, a title that breaks badly.

   typeset(text, locale)        a plain text
   typesetHtml(html, locale)    a rich text: its words only, never its tags
   typesetFields(fields, data, locales)   an object in the files' shape, by the model's fields */

const NBSP = " ";
const NNBSP = " ";
// Sanity's invisible marks (stega) and the zero-width characters they are made of: never a space, never a word
const MARK = "​-‍⁠-⁤﻿";
// a space that may break, and one that may not
const SP = " \\t";
const ANYSP = ` \\t${NBSP}${NNBSP}`;
// the end of a text, its invisible marks allowed after it
const END = `(?=[${ANYSP}]|[${MARK}]*$)`;

const MONTHS_EN =
  "January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec";
const MONTHS_FR = "janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre";
const UNITS_EN = "km|mi|kg|lbs?|oz|ft|cm|mm|ml|min|hrs?|hours?|minutes?|seconds?|days?|nights?|weeks?|months?|years?|%";
const UNITS_FR = "km|kg|cm|mm|ml|min|ans|an|mois|jours?|heures?|minutes?|semaines?|nuits?|m²|pi²|m|g|h|s|l|po|pi";
const SHORT_FR = "à|a|y|le|la|les|de|du|un|une|et|en|ne|se|ce|ou|où|il|on|au|aux|je|tu|ma|ta|sa|mon|ton|son";

/** The rules a locale follows: "en", "fr-CA" (Quebec, the OQLF's), "fr-FR" (France's and Europe's); another
 *  language: none. */
export function norm(locale = "") {
  const [lang, region = ""] = String(locale).toLowerCase().split(/[-_]/);
  if (lang === "en") return "en";
  if (lang === "fr") return region === "ca" || region === "" ? "fr-CA" : "fr-FR";
  return "";
}

/* the quotes a text was typed with: curly by where they stand (after a space or at the start they open) */
function quotesEn(s) {
  return s
    .replace(new RegExp(`(^|[${ANYSP}(\\[{—–-])"`, "g"), "$1“")
    .replace(/"/g, "”")
    .replace(/'(?=\d0?s\b|\d{2}\b)/g, "’") // '90s, '26
    .replace(new RegExp(`(^|[${ANYSP}(\\[{“—–-])'(?=\\S)`, "g"), "$1‘")
    .replace(/'/g, "’");
}
function quotesFr(s) {
  return s
    .replace(new RegExp(`(^|[${ANYSP}(\\[{—–-])"`, "g"), "$1«")
    .replace(/"/g, "»")
    .replace(/'/g, "’")
    .replace(new RegExp(`«[${ANYSP}]*`, "g"), `«${NBSP}`)
    .replace(new RegExp(`[${ANYSP}]*»`, "g"), `${NBSP}»`);
}

/** A plain text set by the rules of its locale (norm()). */
export function typeset(text, locale) {
  if (typeof text !== "string" || !text) return text;
  const rules = norm(locale);
  if (!rules) return text;
  let s = text;
  // both: one ellipsis character, « etc. » never followed by more dots, no two spaces in a row
  s = s.replace(/\betc(?:\.\.\.|…)/g, "etc.").replace(/\.\.\./g, "…").replace(/ {2,}/g, " ");
  if (rules === "en") {
    s = quotesEn(s);
    // a, A and I never end a line
    s = s.replace(new RegExp(`(?<=^|[${ANYSP}(“‘—–-])(a|A|I)[${SP}]+(?=\\S)`, "g"), `$1${NBSP}`);
    // a time, a date, a number and its unit, a title and its name: together
    s = s.replace(new RegExp(`(\\d)[${SP}]+(?=[AaPp]\\.?[Mm]\\b)`, "g"), `$1${NBSP}`);
    s = s.replace(new RegExp(`\\b(${MONTHS_EN})(\\.?)[${SP}]+(?=\\d{1,2}\\b)`, "g"), `$1$2${NBSP}`);
    s = s.replace(new RegExp(`(\\d)[${SP}]+(?=(?:${UNITS_EN})(?![\\p{L}\\d]))`, "gu"), `$1${NBSP}`);
    s = s.replace(new RegExp(`\\b(Mr|Mrs|Ms|Dr|St|No)\\.[${SP}]+(?=[\\p{Lu}\\d])`, "gu"), `$1.${NBSP}`);
    // no space before : ; ! ?
    s = s.replace(new RegExp(`(\\S)[${SP}]+([:;!?])${END}`, "g"), "$1$2");
    return s;
  }
  // French (fr-CA and fr-FR)
  s = quotesFr(s);
  // ordinals and hours as the norm writes them: 2e, 1re, 13 h 30
  s = s
    .replace(/\b(\d+)(?:ième|ème|eme)\b/g, "$1e")
    .replace(/\b1(?:ère|ere)\b/g, "1re")
    .replace(new RegExp(`\\b(\\d{1,2})[${SP}]?h[${SP}]?(\\d{2})\\b`, "g"), `$1${NBSP}h${NBSP}$2`)
    .replace(/\b(\d{1,2})h(?![\p{L}\d])/gu, `$1${NBSP}h`);
  // the short words never end a line (one or two letters: à, de, le, un…)
  s = s.replace(new RegExp(`(?<=^|[${ANYSP}(«“‘'’—–-])(${SHORT_FR})[${SP}]+(?=\\S)`, "giu"), `$1${NBSP}`);
  // a number and its unit or sign, a title and its name, a date's parts, a number's thousands
  s = s.replace(new RegExp(`(\\d)[${SP}]?([%$€])`, "g"), `$1${NBSP}$2`);
  s = s.replace(new RegExp(`(\\d)[${SP}]+(?=(?:${UNITS_FR})(?![\\p{L}\\d]))`, "gu"), `$1${NBSP}`);
  s = s.replace(new RegExp(`(?<![\\p{L}])(M\\.|Mme|Mlle|Dr|Dre|Me|St|Ste)[${SP}]+(?=[\\p{Lu}])`, "gu"), `$1${NBSP}`);
  s = s.replace(new RegExp(`\\b(no|nº|n°)[${SP}]+(?=\\d)`, "g"), `$1${NBSP}`);
  s = s.replace(new RegExp(`(\\d{1,2})[${SP}]+(?=(?:${MONTHS_FR})\\b)`, "giu"), `$1${NBSP}`);
  s = s.replace(new RegExp(`\\b(${MONTHS_FR})[${SP}]+(?=\\d{4}\\b)`, "giu"), `$1${NBSP}`);
  s = s.replace(/(?<![\d,.])(\d{1,3})((?: \d{3})+)(?![\d-]| \d)/g, (_, head, rest) => head + rest.replace(/ /g, NNBSP));
  // the colon's no-break space; ; ! ? close up in Quebec, a thin no-break space in France
  s = s.replace(new RegExp(`([^${ANYSP}])[${ANYSP}]?:${END}`, "g"), `$1${NBSP}:`);
  s =
    rules === "fr-FR"
      ? s.replace(new RegExp(`([^${ANYSP}/=&?!;:])[${ANYSP}]?([;!?])${END}`, "g"), `$1${NNBSP}$2`)
      : s.replace(new RegExp(`(\\S)[${ANYSP}]+([;!?])${END}`, "g"), "$1$2");
  return s;
}

/** A rich text's HTML set by the rules of its locale: the words between its tags, never a tag or what it holds. A
 *  short word just before a link or a bold word (« à <a>l’équipe</a> ») is bound to it too. */
export function typesetHtml(html, locale) {
  const rules = norm(locale);
  if (typeof html !== "string" || !html || !rules) return html;
  const short = new RegExp(`(?:^|(?<=[${ANYSP}(«“‘—–-]))(${rules === "en" ? "a|A|I" : SHORT_FR})[${SP}]+$`, rules === "en" ? "u" : "iu");
  const parts = html.split(/(<[^>]*>)/);
  return parts
    .map((part, i) => {
      if (part.startsWith("<")) return part;
      const set = typeset(part, locale);
      // the next tag opens an inline element: the short word stays with its first word
      return /^<(a|strong|em|b|i|span|mark|abbr)\b/i.test(parts[i + 1] ?? "") ? set.replace(short, `$1${NBSP}`) : set;
    })
    .join("");
}

/* fields that are never words on the page, whatever their kind: a link, an id, a choice, the <head>'s words */
const NOT_WORDS = /^(id|slug|href|url|link|src|email|phone|tel|lang|alt|.*Alt|seo.*|.*Url|.*Href)$/;
const TEXT = new Set(["str", "txt", "lstr", "ltxt", "lpars", "rich", "lrich"]);

/** An object in the files' shape (a page's, a list's item, a collection's item) with each text field of `fields` set:
 *  `locales` are the site's languages as the model has them ({ id, suffix }) with their locale ("fr-CA"). `skip`: the
 *  model's UNMARKED. Gives a new object; what is not a text stays as it is. */
export function typesetFields(fields, data, locales, skip = []) {
  if (!data || typeof data !== "object") return data;
  const out = { ...data };
  const never = new Set(skip);
  for (const fl of fields) {
    if (never.has(fl.name) || NOT_WORDS.test(fl.name)) continue;
    if (fl.kind === "objs" && fl.of && Array.isArray(out[fl.name])) {
      out[fl.name] = out[fl.name].map((o) => typesetFields(fl.of, o, locales, skip));
      continue;
    }
    if (!TEXT.has(fl.kind)) continue;
    const html = fl.kind === "rich" || fl.kind === "lrich" || Boolean(fl.marks && fl.marks.length);
    const set = (v, locale) => (typeof v === "string" ? (html ? typesetHtml(v, locale) : typeset(v, locale)) : v);
    const one = fl.kind === "str" || fl.kind === "txt" || fl.kind === "rich";
    for (const lang of one ? locales.slice(0, 1) : locales) {
      const key = one ? fl.name : fl.name + lang.suffix;
      const v = out[key];
      if (Array.isArray(v)) out[key] = v.map((x) => set(x, lang.locale));
      else if (v !== undefined) out[key] = set(v, lang.locale);
    }
  }
  return out;
}
