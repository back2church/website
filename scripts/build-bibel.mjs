// Builds bibel/data/*.json for the NDÜ Bible reader (bibel/index.html) from the chapter Markdown files.
//
//   node scripts/build-bibel.mjs "<path to>/Projekt NDÜ"
//
// Reads <NN-Book>/<Book>-<chapter>.md ("# Book", "## Kapitel N", "<sup>1</sup> verse…", an optional "*psalm title*").
// Folders starting with "_" (such as _Inbox) are skipped.
// Translation notes come from <Book>_Notizen.md: under "## Kapitel N", one line per note, "- **V. 9** text"
// (also "V. 5–6", "V. 2, 4", or "Titel" for a psalm title). "## Allgemein" is internal and never published.
// NDUE-Tools/ndue_publish.py on the Mac writes the same files, so change both together.
// Every chapter gets the status "review", unless it is listed in bibel/data/published.json, e.g. {"43": [1, 2, 3]}.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = process.argv[2];
if (!src) { console.error('Usage: node scripts/build-bibel.mjs "<path to>/Projekt NDÜ"'); process.exit(1); }
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'bibel', 'data');

// [slug, name, abbreviation, number of chapters] in the order of the book folders 01–66
const BOOKS = `1mose|1. Mose|1Mo|50;2mose|2. Mose|2Mo|40;3mose|3. Mose|3Mo|27;4mose|4. Mose|4Mo|36;5mose|5. Mose|5Mo|34
josua|Josua|Jos|24;richter|Richter|Ri|21;rut|Rut|Rut|4;1samuel|1. Samuel|1Sam|31;2samuel|2. Samuel|2Sam|24;1koenige|1. Könige|1Kön|22;2koenige|2. Könige|2Kön|25;1chronik|1. Chronik|1Chr|29;2chronik|2. Chronik|2Chr|36;esra|Esra|Esr|10;nehemia|Nehemia|Neh|13;ester|Ester|Est|10
hiob|Hiob|Hiob|42;psalmen|Psalmen|Ps|150;sprueche|Sprüche|Spr|31;prediger|Prediger|Pred|12;hohelied|Hohelied|Hld|8
jesaja|Jesaja|Jes|66;jeremia|Jeremia|Jer|52;klagelieder|Klagelieder|Klgl|5;hesekiel|Hesekiel|Hes|48;daniel|Daniel|Dan|12
hosea|Hosea|Hos|14;joel|Joel|Joel|3;amos|Amos|Am|9;obadja|Obadja|Obd|1;jona|Jona|Jona|4;micha|Micha|Mi|7;nahum|Nahum|Nah|3;habakuk|Habakuk|Hab|3;zefanja|Zefanja|Zef|3;haggai|Haggai|Hag|2;sacharja|Sacharja|Sach|14;maleachi|Maleachi|Mal|4
matthaeus|Matthäus|Mt|28;markus|Markus|Mk|16;lukas|Lukas|Lk|24;johannes|Johannes|Joh|21;apostelgeschichte|Apostelgeschichte|Apg|28
roemer|Römer|Röm|16;1korinther|1. Korinther|1Kor|16;2korinther|2. Korinther|2Kor|13;galater|Galater|Gal|6;epheser|Epheser|Eph|6;philipper|Philipper|Phil|4;kolosser|Kolosser|Kol|4;1thessalonicher|1. Thessalonicher|1Thess|5;2thessalonicher|2. Thessalonicher|2Thess|3;1timotheus|1. Timotheus|1Tim|6;2timotheus|2. Timotheus|2Tim|4;titus|Titus|Tit|3;philemon|Philemon|Phlm|1
hebraeer|Hebräer|Hebr|13;jakobus|Jakobus|Jak|5;1petrus|1. Petrus|1Petr|5;2petrus|2. Petrus|2Petr|3;1johannes|1. Johannes|1Joh|5;2johannes|2. Johannes|2Joh|1;3johannes|3. Johannes|3Joh|1;judas|Judas|Jud|1
offenbarung|Offenbarung|Offb|22`.split(/[;\n]/).map(l => l.split('|'));

function parse(file) {
  const ch = { v: [] };
  let nr = 0;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(Boolean)) {
    let m;
    if ((m = line.match(/^## (?:Kapitel|Psalm) (\d+)$/))) nr = +m[1];
    else if (/^# /.test(line)) continue;
    else if ((m = line.match(/^<sup>(\d+)<\/sup> (.+)$/))) ch.v.push([+m[1], m[2]]);
    else if (!ch.v.length && (m = line.match(/^\*(.+)\*$/))) ch.t = m[1];
    else throw new Error(`${file}: unexpected line "${line.slice(0, 80)}"`);
  }
  if (!nr || !ch.v.length) throw new Error(`${file}: no chapter heading or no verses`);
  ch.v.forEach(([n], i) => { if (i && n <= ch.v[i - 1][0]) throw new Error(`${file}: verse ${n} out of order`); });
  return [nr, ch];
}

// Adds the notes to their chapters as ch.n = [[verse numbers, label, text], …]; verse 0 is the psalm title.
function addNotes(file, chapters) {
  let nr = 0;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(Boolean)) {
    if (line.startsWith('## ')) { nr = +(line.match(/^## (?:Kapitel|Psalm) (\d+)$/)?.[1] || 0); continue; }
    if (!nr || line.startsWith('#')) continue;
    const ch = chapters[nr], m = line.match(/^- \*\*(Titel|V\. (\d+(?:–\d+)?(?:, \d+(?:–\d+)?)*))\*\* (.+)$/);
    if (!ch || !m || (!m[2] && !ch.t)) { console.warn(`  NOTE SKIPPED ${path.basename(file)}, ${nr}: ${line.slice(0, 80)}`); continue; }
    let on = [0];
    if (m[2]) {
      const have = ch.v.map(v => v[0]), ranges = m[2].split(', ').map(r => r.split('–').map(Number));
      on = have.filter(v => ranges.some(r => v >= r[0] && v <= r[r.length - 1]));
      // a verse that is left out of the text (missing in the oldest manuscripts): show its note on the verse before it
      if (!on.length) on = [have.filter(v => v < ranges[0][0]).pop() ?? have[0]];
    }
    (ch.n ||= []).push([on, m[1], m[3]]);
  }
}

fs.mkdirSync(out, { recursive: true });
const pubFile = path.join(out, 'published.json');
const published = fs.existsSync(pubFile) ? JSON.parse(fs.readFileSync(pubFile, 'utf8')) : {};
const dirs = fs.readdirSync(src);
let total = 0;
const index = BOOKS.map(([slug, name, abbr, count], i) => {
  const id = String(i + 1).padStart(2, '0'), dir = dirs.find(d => d.startsWith(id + '-'));
  const files = dir ? fs.readdirSync(path.join(src, dir)).filter(f => /-\d+\.md$/.test(f)).sort() : [];
  const chapters = {};
  for (const f of files) {
    const [nr, ch] = parse(path.join(src, dir, f));
    if (nr !== +f.match(/(\d+)\.md$/)[1] || nr > +count) throw new Error(`${f}: heading says chapter ${nr}`);
    chapters[nr] = ch;
  }
  for (const f of dir ? fs.readdirSync(path.join(src, dir)).filter(f => f.endsWith('_Notizen.md')) : []) addNotes(path.join(src, dir, f), chapters);
  const have = Object.keys(chapters).map(Number), file = path.join(out, id + '.json');
  if (have.length) fs.writeFileSync(file, JSON.stringify(chapters)); else fs.rmSync(file, { force: true });
  total += have.length;
  return { id, slug, name, abbr, count: +count, have, done: (published[id] || []).filter(n => have.includes(n)) };
});
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index));
console.log(`${total} chapters in ${index.filter(b => b.have.length).length} books`);
