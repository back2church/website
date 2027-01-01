# back2church.org

Static website for **back2church.org**: landing page, Good News & Truth app link (gospel.back2church.org) and a searchable wiki fed from the Notion "B2C master database". Hosted free on GitHub Pages.

## Pages
- `index.html` home, `wiki/` wiki search and list, `apps/` introduction of the apps, `404.html`. Shared: `assets/site.css`, `assets/site.js` (header, "Menu" / "Apps" list with install, "Aa" settings, footer).
- Installable apps, each with its own `manifest.webmanifest` and icon: website (`/`), Wiki (`/wiki/`), NDÜ Bibel (`/bibel/`). The Gospel app and the worship player live in their own repositories.
- A new top-level folder must be added to the `cp` line in `.github/workflows/deploy.yml`.

## How the wiki works
- `scripts/sync-notion.mjs` runs in GitHub Actions on every push and hourly (at :17).
- It exports **only** public entries to `data/wiki.json`:
  - Entry type **Teaching / Sermon / Resources** or a resource kind (**Book, Website, Video, Images, Audio / Podcast**, also "Resources: Book") → shown as Resource with its kind, and
  - Status **Published**.
- Exported properties: Entry type, Language, Series (titles of the linked series pages), Lesson type, Ministry, Level, Category, Tags, Source URL. Summary, Key Scriptures, Slug and private fields are not exported.
- Bible references in the page text become links (`scripts/verse-links.mjs`):
  - English pages: "John 3:16", "1 Cor 15:1-5", "Matthew 5:3-12; 6:1-4" → the passage in the **NASB 1995** on BibleGateway.
  - German pages (Language = German): "Johannes 3,16", "1. Mose 1:1-3", "1Kor 15,1-5" → our **NDÜ** in the Bible reader (`bibel/`), with the verse text in a tooltip (hover or tap) and a small **ELB03** link (Elberfelder, Edition CSV) on bible.com. The tooltip also links the **NLB** on bibleserver.com. A reference to a verse the NDÜ leaves out goes to ELB03 and NLB.
  - German pages and the reader count like the Elberfelder (Psalm superscriptions are verses, Joel has 4 chapters, Maleachi 3). The files in `bibel/data/` still count like English Bibles; `bibel/numbering.js` converts them for the reader, the tooltip and the sync.
  - Text that is already a link or code is left alone. Names that are also everyday words (Job, Mark, John, Lukas, Rut, …) are only linked with a verse, so prose like "Mark my words" stays plain.
- Full list of what the site needs from Notion: Notion page "Notion dependencies – website, app & automations" (back2church Dashboard).
- Contacts, Tasks, Meetings, Events, drafts and private fields (Email, Mobile, Address, Birthdate) are never exported. Pages titled "…template…" are skipped.
- To publish a teaching: set its Status to **Published** in Notion. It appears after the next hourly run (or run the workflow manually: Actions → "Sync Notion wiki & deploy" → Run workflow).

## Bible reader (NDÜ)
- `bibel/index.html` is the reader for the "Neue Deutsche Übersetzung" (back2church.org/bibel/). It reads one JSON file per book from `bibel/data/`.
- The JSON is built from the chapter Markdown files on the Mac, not from Notion: `node scripts/build-bibel.mjs "<path to>/Projekt NDÜ"`, then commit `bibel/data/`. `_Inbox` is never published.
- Tapping a verse opens its translation notes and "Vers kopieren". The notes come from `<Book>_Notizen.md`, one line per note under `## Kapitel N`: `- **V. 9** text` (also `V. 5–6`, `V. 2, 4`, `Titel`). The `## Allgemein` section is internal and not published. The script lists every line it could not match.
- Paragraph breaks are in `bibel/data/paragraphs.json` (petuchah/setumah marks of the Hebrew text, paragraphs of the SBLGNT), built by `python3 scripts/build-paragraphs.py <morphhb> <SBLGNT>`. Job, Psalms, Proverbs, Song of Songs and Lamentations have none. Text updates do not change this file.
- Word explanations are in `bibel/data/glossary.json`: `w` (headword), `f` (every form as it stands in the text, case-sensitive), `d` (explanation), `r` (example verse) and optionally `books` (book numbers). The reader marks the first hit per chapter.
- "Nur Text" is the reading mode: it hides the menu, verse numbers, note signs and brackets, and a tap on the text brings them back. Under "Aa" the reader chooses between scrolling and swiping pages, the font, one verse per line or running text, and whether verse numbers and chapter titles are shown. The choices are saved in the browser as `ndue-*`.
- Chapters show "In Überprüfung" until they are listed in `bibel/data/published.json`, e.g. `{"43": [1, 2, 3]}` for John 1–3. Run the script again after changing it.

## One-time setup
1. **Repo:** push this folder to `back2church/website` (branch `main`).
2. **Pages:** Settings → Pages → Source: **GitHub Actions**. Custom domain: `back2church.org` → Save → tick **Enforce HTTPS** once available.
3. **Notion key** (free):
   - https://www.notion.so/profile/integrations → New integration → name "back2church website", type Internal, capability **Read content only** → copy the secret.
   - In Notion open **B2C master database** → ••• → Connections → add "back2church website".
   - GitHub repo → Settings → Secrets and variables → Actions → New repository secret: `NOTION_TOKEN` = the secret.
4. **DNS** (WordPress.com, domain back2church.org): apex A records → 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153; `www` CNAME → `back2church.github.io`. Google mail records (MX/SPF) stay unchanged.

## Local preview
`python3 -m http.server` in this folder, open http://localhost:8000. Optional: `NOTION_TOKEN=… node scripts/sync-notion.mjs` to refresh `data/wiki.json`.
