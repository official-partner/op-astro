# review/copy/: the client's words, as they gave them

What the wireframes are written from (docs/wireframes.md; OP's skill op-wireframes), kept in the repository so the team
sees what changed and `npm run wf-copy` checks every final text of the wireframes against it.

- The client's copy deck, word for word, in Markdown: one file per deck (`deck.md`, or `deck-draft-2.md` when there are
  several), its headings as the deck has them. Never corrected here: a typo fixed on a page is written in PROJECT.md
  with its original.
- A teammate's notes on the deck (`notes.md`): who, when, and each edit as « before » then « after ». They are final.
- The current site's content the wireframes use (`current-site.md`): its pages, its people, its projects, its awards,
  as the site has them, with where each comes from.
- The interface's words (Menu, Close, See the case study) are not here: they are the kit's list
  (scripts/wf-copy.mjs) and PROJECT.md's « Wireframes: interface words ».

`example.md` is the starter's example (the pages of src/data/wf/example.json): a site deletes it with the example.
