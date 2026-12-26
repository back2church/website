// Turns Bible references in (already HTML-escaped) text into links.
//   English pages: "John 3:16", "1 Cor 15:1-5"   → NASB 1995 on BibleGateway.
//   German pages:  "Johannes 3,16", "1. Mose 1:1" → our NDÜ translation in the Bible reader (bibel/),
//                  plus a small "ELB03" link (Elberfelder, Edition CSV 2003) on bible.com.
//                  The data attributes feed the verse tooltip in index.html.
//                  A reference the NDÜ has no verse for goes to ELB03, with a small "NLB" link.
// No dependencies.

import { readFileSync } from 'node:fs';
import '../bibel/numbering.js';   // German verse numbering

const ndue = file => JSON.parse(readFileSync(new URL(`../bibel/data/${file}.json`, import.meta.url), 'utf8'));
// NDÜ books in canonical order (the same order as BOOKS below); chapters are loaded on first use.
// References on German pages are read with German verse numbering (Psalm 51,12; Joel 3,1).
const { ndueNumbering: numbering } = globalThis;
const INDEX = numbering.index(ndue('index')), CACHE = new Map();
const chapters = id => CACHE.get(id) || CACHE.set(id, numbering.book(id, ndue(id))).get(id);

// [USFM code, English name + abbreviations, German name (bibleserver) + abbreviations]
const BOOKS = [
  ['GEN', ['Genesis', 'Gen', 'Gn'], ['1. Mose', '1 Mo', 'Genesis']],
  ['EXO', ['Exodus', 'Exod', 'Ex'], ['2. Mose', '2 Mo', 'Exodus']],
  ['LEV', ['Leviticus', 'Lev'], ['3. Mose', '3 Mo', 'Levitikus']],
  ['NUM', ['Numbers', 'Num'], ['4. Mose', '4 Mo', 'Numeri']],
  ['DEU', ['Deuteronomy', 'Deut', 'Dt'], ['5. Mose', '5 Mo', 'Deuteronomium']],
  ['JOS', ['Joshua', 'Josh'], ['Josua', 'Jos']],
  ['JDG', ['Judges', 'Judg'], ['Richter', 'Ri']],
  ['RUT', ['Ruth'], ['Rut', 'Ruth']],
  ['1SA', ['1 Samuel', '1 Sam'], ['1. Samuel', '1 Sam']],
  ['2SA', ['2 Samuel', '2 Sam'], ['2. Samuel', '2 Sam']],
  ['1KI', ['1 Kings', '1 Kgs'], ['1. Könige', '1 Kön', '1 Koenige']],
  ['2KI', ['2 Kings', '2 Kgs'], ['2. Könige', '2 Kön', '2 Koenige']],
  ['1CH', ['1 Chronicles', '1 Chr', '1 Chron'], ['1. Chronik', '1 Chr']],
  ['2CH', ['2 Chronicles', '2 Chr', '2 Chron'], ['2. Chronik', '2 Chr']],
  ['EZR', ['Ezra'], ['Esra', 'Esr']],
  ['NEH', ['Nehemiah', 'Neh'], ['Nehemia', 'Neh']],
  ['EST', ['Esther', 'Esth'], ['Ester', 'Esther', 'Est']],
  ['JOB', ['Job'], ['Hiob', 'Ijob', 'Hi']],
  ['PSA', ['Psalms', 'Psalm', 'Ps', 'Psa'], ['Psalm', 'Psalmen', 'Ps']],
  ['PRO', ['Proverbs', 'Prov', 'Pr'], ['Sprüche', 'Spr', 'Sprueche']],
  ['ECC', ['Ecclesiastes', 'Eccl', 'Eccles'], ['Prediger', 'Pred', 'Kohelet']],
  ['SNG', ['Song of Solomon', 'Song of Songs', 'Song'], ['Hoheslied', 'Hld']],
  ['ISA', ['Isaiah', 'Isa'], ['Jesaja', 'Jes']],
  ['JER', ['Jeremiah', 'Jer'], ['Jeremia', 'Jer']],
  ['LAM', ['Lamentations', 'Lam'], ['Klagelieder', 'Klgl']],
  ['EZK', ['Ezekiel', 'Ezek'], ['Hesekiel', 'Hes', 'Ezechiel', 'Ez']],
  ['DAN', ['Daniel', 'Dan'], ['Daniel', 'Dan']],
  ['HOS', ['Hosea', 'Hos'], ['Hosea', 'Hos']],
  ['JOL', ['Joel'], ['Joel']],
  ['AMO', ['Amos'], ['Amos', 'Am']],
  ['OBA', ['Obadiah', 'Obad'], ['Obadja', 'Obd']],
  ['JON', ['Jonah'], ['Jona', 'Jon']],
  ['MIC', ['Micah', 'Mic'], ['Micha', 'Mi']],
  ['NAM', ['Nahum', 'Nah'], ['Nahum', 'Nah']],
  ['HAB', ['Habakkuk', 'Hab'], ['Habakuk', 'Hab']],
  ['ZEP', ['Zephaniah', 'Zeph'], ['Zefanja', 'Zephanja', 'Zef']],
  ['HAG', ['Haggai', 'Hag'], ['Haggai', 'Hag']],
  ['ZEC', ['Zechariah', 'Zech'], ['Sacharja', 'Sach']],
  ['MAL', ['Malachi', 'Mal'], ['Maleachi', 'Mal']],
  ['MAT', ['Matthew', 'Matt', 'Mt'], ['Matthäus', 'Mt', 'Matthaeus']],
  ['MRK', ['Mark', 'Mk'], ['Markus', 'Mk']],
  ['LUK', ['Luke', 'Lk'], ['Lukas', 'Lk']],
  ['JHN', ['John', 'Jn'], ['Johannes', 'Joh']],
  ['ACT', ['Acts'], ['Apostelgeschichte', 'Apg']],
  ['ROM', ['Romans', 'Rom'], ['Römer', 'Röm', 'Roemer']],
  ['1CO', ['1 Corinthians', '1 Cor'], ['1. Korinther', '1 Kor']],
  ['2CO', ['2 Corinthians', '2 Cor'], ['2. Korinther', '2 Kor']],
  ['GAL', ['Galatians', 'Gal'], ['Galater', 'Gal']],
  ['EPH', ['Ephesians', 'Eph'], ['Epheser', 'Eph']],
  ['PHP', ['Philippians', 'Phil'], ['Philipper', 'Phil']],
  ['COL', ['Colossians', 'Col'], ['Kolosser', 'Kol']],
  ['1TH', ['1 Thessalonians', '1 Thess'], ['1. Thessalonicher', '1 Thess', '1 Thes']],
  ['2TH', ['2 Thessalonians', '2 Thess'], ['2. Thessalonicher', '2 Thess', '2 Thes']],
  ['1TI', ['1 Timothy', '1 Tim'], ['1. Timotheus', '1 Tim']],
  ['2TI', ['2 Timothy', '2 Tim'], ['2. Timotheus', '2 Tim']],
  ['TIT', ['Titus'], ['Titus', 'Tit']],
  ['PHM', ['Philemon', 'Phlm', 'Philem'], ['Philemon', 'Phlm']],
  ['HEB', ['Hebrews', 'Heb'], ['Hebräer', 'Hebr', 'Hebraeer']],
  ['JAS', ['James', 'Jas'], ['Jakobus', 'Jak']],
  ['1PE', ['1 Peter', '1 Pet'], ['1. Petrus', '1 Petr', '1 Pt']],
  ['2PE', ['2 Peter', '2 Pet'], ['2. Petrus', '2 Petr', '2 Pt']],
  ['1JN', ['1 John', '1 Jn'], ['1. Johannes', '1 Joh']],
  ['2JN', ['2 John', '2 Jn'], ['2. Johannes', '2 Joh']],
  ['3JN', ['3 John', '3 Jn'], ['3. Johannes', '3 Joh']],
  ['JUD', ['Jude'], ['Judas', 'Jud']],
  ['REV', ['Revelation', 'Rev'], ['Offenbarung', 'Offb']],
];

// Names that are also everyday words or names: link them only with a verse.
const NEEDS_VERSE = {
  en: new Set(['JOB', 'MRK', 'ACT', 'NUM', 'JDG', 'RUT', 'AMO', 'JOL', 'JUD', 'JAS', 'TIT', 'SNG',
    'LAM', 'REV', 'DAN', 'JHN']),
  de: new Set(['RUT', 'AMO', 'JOL', 'JUD', 'TIT', 'DAN', 'MAL', 'MIC', 'JON', 'HAB', 'EST', 'JHN',
    'MRK', 'LUK', 'MAT', 'JAS', 'JOS', 'HOS']),
};

const norm = s => s.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').replace(/^([1-5])(?=\p{L})/u, '$1 ');
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function build(lang) {
  const lookup = new Map();
  for (const b of BOOKS) for (const n of b[lang === 'de' ? 2 : 1]) lookup.set(norm(n), b);
  const names = [...lookup.keys()].sort((a, b) => b.length - a.length)
    .map(n => escRe(n).replace(/^([1-5]) /, '$1\\.?\\s?').replace(/ /g, '\\s+'));
  const D = '[-–—]';
  const V = lang === 'de' ? '[:,]' : ':';                   // German: "3,16" or "3:16"
  const LIST = lang === 'de' ? '\\.' : ',';                  // German verse lists: "3,16.18"
  const LOC = `\\d{1,3}(?:${V}\\d{1,3}(?:${D}\\d{1,3}(?:${V}\\d{1,3})?)?(?:${LIST}\\s?\\d{1,3}(?:${D}\\d{1,3})?)*(?:\\s?ff?\\.)?|${D}\\d{1,3})?`;
  const MORE = `(?:;\\s?\\d{1,3}${V}\\d{1,3}(?:${D}\\d{1,3}(?:${V}\\d{1,3})?)?(?:${LIST}\\s?\\d{1,3}(?:${D}\\d{1,3})?)*)*`;
  const re = new RegExp(`(?<![\\p{L}\\d&])(${names.join('|')})\\.?\\s+(${LOC}${MORE})(?![\\p{L}\\d]|[:,.]\\d)`, 'giu');
  return { lookup, re };
}
const RX = { en: build('en'), de: build('de') };

const amp = s => s.replace(/&/g, '&amp;');
const link = (url, text, cls = 'verse') =>
  `<a class="${cls}" href="${amp(url)}" target="_blank" rel="noopener">${text}</a>`;

function english(book, loc, text) {
  // "5:3-12; 6:1-4" → "Matthew 5:3-12;Matthew 6:1-4" so each part keeps its book.
  const q = loc.replace(/[–—]/g, '-').replace(/\s+/g, '').split(';').map(p => `${book[1][0]} ${p}`).join(';');
  return link(`https://www.biblegateway.com/passage/?search=${encodeURIComponent(q)}&version=NASB1995`, text);
}

// "3,16-18.20;4,1" → passages [chapter, verse, end chapter, end verse]; a whole chapter has verse 0.
function passages(loc, oneChapter) {
  const out = [];
  for (const part of loc.split(';')) {
    let ch = oneChapter ? 1 : 0;
    for (const item of part.split('.').filter(Boolean)) {
      const m = /^(?:(\d+)[:,])?(\d+)(?:-(?:(\d+)[:,])?(\d+))?(ff?)?$/.exec(item);
      if (!m) continue;
      if (m[1]) ch = +m[1];
      const a = +m[2], b = m[4] ? +m[4] : a + (m[5] ? m[5].length : 0);
      out.push(ch ? [ch, a, m[3] ? +m[3] : ch, b] : [a, 0, b, 0]);
    }
  }
  return out;
}

// The reader link and tooltip data for a reference, or null if the NDÜ does not have it.
function reader(book, loc) {
  const b = INDEX[BOOKS.indexOf(book)];
  const list = passages(loc.replace(/(ff?)\.(?=;|$)/g, '$1'), b.count === 1);
  if (!list.length) return null;
  // A verse the NDÜ has inside another one (e.g. 4. Mose 25,19) points to that verse.
  for (const p of list) if (p[1]) {
    [p[0], p[1]] = numbering.resolve(b.id, p[0], p[1]);
    [p[2], p[3]] = numbering.resolve(b.id, p[2], p[3]);
  }
  const has = ([c, a, c2, z]) => {
    const ch = b.have.includes(c) && chapters(b.id)[c];
    return !!ch && (!a || a <= (ch.titles || 0) || ch.v.some(([n]) => n >= a && (c2 > c || n <= Math.max(a, z))));
  };
  if (!list.every(has)) return null;
  const [c, a, c2, z] = list[0];
  const url = `bibel/#/${b.slug}/${c}${a ? `/${a}${c2 === c && z > a ? `-${z}` : ''}` : ''}`;
  const verses = list.filter(p => p[1]).map(([x, y, x2, y2]) => `${x}:${y}-${x2}:${y2}`).join(',');
  return { url, data: verses ? ` data-b="${b.id}" data-s="${verses}"` : '' };
}

function german(book, loc, text) {
  const clean = loc.replace(/[–—]/g, '-').replace(/\s+/g, '');
  // bible.com takes one passage: the first part, within one chapter ("3,16-18" → JHN.3.16-18).
  const m = /^(\d+)(?:[:,](\d+)(?:-(\d+)(?![:,\d]))?)?/.exec(clean);
  const usfm = `${book[0]}.${m[1]}${m[2] ? `.${m[2]}${m[3] ? `-${m[3]}` : ''}` : ''}`;
  const elb = `https://www.bible.com/bible/2351/${usfm}.ELBBK`;
  // bibleserver understands German names and the full reference ("1.Mose1,1-3;2,4").
  const bs = book[2][0].replace(/\.\s/, '.') + clean.replace(/ff?\.$/, '').replace(/:/g, ',');
  const nlb = `https://www.bibleserver.com/NLB/${encodeURIComponent(bs)}`;
  const own = reader(book, clean);
  if (!own) return `${link(elb, text)}<sup>${link(nlb, 'NLB', 'verse-alt')}</sup>`;
  const main = `<a class="verse ndue" href="${own.url}"${own.data} data-nlb="${amp(nlb)}" target="_blank" rel="noopener">${text}</a>`;
  return `${main}<sup>${link(elb, 'ELB03', 'verse-alt')}</sup>`;
}

export function linkVerses(escaped, lang = 'en') {
  const L = lang === 'de' ? 'de' : 'en';
  const { lookup, re } = RX[L];
  return escaped.replace(re, (m, rawBook, loc) => {
    if (!/^[1-5\p{Lu}]/u.test(rawBook.trim())) return m;     // books start with a capital
    const book = lookup.get(norm(rawBook));
    if (!book) return m;
    if (NEEDS_VERSE[L].has(book[0]) && !/\d[:,]\d/.test(loc)) return m;
    return L === 'de' ? german(book, loc, m) : english(book, loc, m);
  });
}
