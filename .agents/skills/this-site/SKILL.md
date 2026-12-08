---
name: this-site
description: What this site is made of and how to change it without breaking it. Read it before any work on this site, whoever asks (the team, the client, OP's app).
---

<!-- The site's own skill (Sam, Dec 7: the plan « OP bêta », Le skill de chaque projet). Claude writes it at the end of
     the build and keeps it true at every change of structure (a page, a section kind, a collection, a language, a
     component). One or two pages at most: it is read before every request, and every reading costs. Facts only, each
     where it lives in the repository; the method is OP's skills', never repeated here. Until the build, it says the site
     is the starter's. Replace every line in angle brackets. -->

# <The site's name>

<One line: the client, what the site is for, its language(s).> Built from <the Figma file, the current site at its
address, wireframes>. The decisions are in PROJECT.md, the system in DESIGN.md.

## The pages
| Page | File | Its sections, in order |
| --- | --- | --- |
| <Accueil> | src/pages/index.astro | <Hero, Services, Témoignages, Contact> |

<Where each text lives: in the page itself, in src/data/<name>.json (a block's list), or in a collection's item.>

## The content
<Each collection: its folder in src/content/, its fields that show, the page that lists it, the template of its items.
How to add one: a file named by its slug, its name filled, `visible` true. « None: every text is in its page » when
there is none.>

## The system
- Tokens: system/site.json, written into src/styles/base.css by `npm run system` (never base.css by hand).
- Global classes: <name, what it does> (src/styles/project.css).
- Components made for the site: <name: what it is, where it is used> (src/components/content/, section/).
- The sections a page may use: <the section components>, nothing drawn outside them.

## The languages
<« One: fr-CA. » Or each language, its folder, how a page and its other language stay in step (docs/languages.md):
change both in the same commit.>

## Writing
<The tone in a few words, the client's words kept as written, the brand's rules: its name spelled one way, what is
never written.> No slogans, no exclamation marks, no em dashes.

## Who changes what
- The client alone: <texts, pictures, items of the collections, a block's items (copy, move, delete)>.
- The team: <the system, a new page, a new section kind, a new collection, a language, the motion>. A client's ask
  that goes against the system is not built: Claude says so and the team or the client decides.

## Before saying it is done
`npm run check` and `npm run build` clean (its last line: `site.json: N pages`); the changed pages looked at with
`npm run shot -- <page> 1440 390`; <this site's own checks: npm run measure, widths, media>. Without the repository
(OP's connector only): say what could not be checked.
