// Turns Bible references in (already HTML-escaped) text into links to the
// passage in the NASB 1995 on BibleGateway, e.g. "John 3:16" or "1 Cor 15:1-5".
// English book names and common abbreviations only. No dependencies.

const VERSION = 'NASB1995';

// Canonical book name → extra spellings / abbreviations.
const BOOKS = {
  'Genesis': ['Gen', 'Gn'], 'Exodus': ['Exod', 'Ex'], 'Leviticus': ['Lev'], 'Numbers': ['Num'],
  'Deuteronomy': ['Deut', 'Dt'], 'Joshua': ['Josh'], 'Judges': ['Judg'], 'Ruth': [],
  '1 Samuel': ['1 Sam'], '2 Samuel': ['2 Sam'], '1 Kings': ['1 Kgs'], '2 Kings': ['2 Kgs'],
  '1 Chronicles': ['1 Chr', '1 Chron'], '2 Chronicles': ['2 Chr', '2 Chron'], 'Ezra': [],
  'Nehemiah': ['Neh'], 'Esther': ['Esth'], 'Job': [], 'Psalms': ['Psalm', 'Ps', 'Psa'],
  'Proverbs': ['Prov', 'Pr'], 'Ecclesiastes': ['Eccl', 'Eccles'],
  'Song of Solomon': ['Song of Songs', 'Song'], 'Isaiah': ['Isa'], 'Jeremiah': ['Jer'],
  'Lamentations': ['Lam'], 'Ezekiel': ['Ezek'], 'Daniel': ['Dan'], 'Hosea': ['Hos'],
  'Joel': [], 'Amos': [], 'Obadiah': ['Obad'], 'Jonah': [], 'Micah': ['Mic'], 'Nahum': ['Nah'],
  'Habakkuk': ['Hab'], 'Zephaniah': ['Zeph'], 'Haggai': ['Hag'], 'Zechariah': ['Zech'],
  'Malachi': ['Mal'], 'Matthew': ['Matt', 'Mt'], 'Mark': ['Mk'], 'Luke': ['Lk'], 'John': ['Jn'],
  'Acts': [], 'Romans': ['Rom'], '1 Corinthians': ['1 Cor'], '2 Corinthians': ['2 Cor'],
  'Galatians': ['Gal'], 'Ephesians': ['Eph'], 'Philippians': ['Phil'], 'Colossians': ['Col'],
  '1 Thessalonians': ['1 Thess'], '2 Thessalonians': ['2 Thess'], '1 Timothy': ['1 Tim'],
  '2 Timothy': ['2 Tim'], 'Titus': [], 'Philemon': ['Phlm', 'Philem'], 'Hebrews': ['Heb'],
  'James': ['Jas'], '1 Peter': ['1 Pet'], '2 Peter': ['2 Pet'], '1 John': ['1 Jn'],
  '2 John': ['2 Jn'], '3 John': ['3 Jn'], 'Jude': [], 'Revelation': ['Rev'],
};

// Names that are also everyday words or names: link them only with "chapter:verse".
const NEEDS_VERSE = new Set(['Job', 'Mark', 'Acts', 'Numbers', 'Judges', 'Ruth', 'Amos', 'Joel',
  'Jude', 'James', 'Titus', 'Song of Solomon', 'Lamentations', 'Revelation', 'Daniel', 'John']);

const lookup = new Map();
for (const [name, alts] of Object.entries(BOOKS))
  for (const n of [name, ...alts]) lookup.set(n.toLowerCase().replace(/\s+/g, ' '), name);

const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const names = [...lookup.keys()].sort((a, b) => b.length - a.length)
  .map(n => escRe(n).replace(/^([123]) /, '$1\\.?\\s?').replace(/ /g, '\\s+'));

const DASH = '[-–—]';
// chapter, optional :verse, ranges (5:1-12, 5:1–7:29, 5–7) and verse lists (5:3, 9).
const LOC = `\\d{1,3}(?::\\d{1,3}(?:${DASH}\\d{1,3}(?::\\d{1,3})?)?(?:,\\s?\\d{1,3}(?:${DASH}\\d{1,3})?)*|${DASH}\\d{1,3})?`;
// More passages of the same book: "; 6:1-4" (needs chapter:verse).
const MORE = `(?:;\\s?\\d{1,3}:\\d{1,3}(?:${DASH}\\d{1,3}(?::\\d{1,3})?)?(?:,\\s?\\d{1,3}(?:${DASH}\\d{1,3})?)*)*`;
const RE = new RegExp(`(?<![\\w&])(${names.join('|')})\\.?\\s+(${LOC}${MORE})(?!\\w|:\\d)`, 'gi');

function href(book, loc) {
  // "5:3-12; 6:1-4" → "Matthew 5:3-12;Matthew 6:1-4" so each part keeps its book.
  const q = loc.replace(/[–—]/g, '-').replace(/\s+/g, '').split(';').map(p => `${book} ${p}`).join(';');
  return `https://www.biblegateway.com/passage/?search=${encodeURIComponent(q)}&version=${VERSION}`;
}

export function linkVerses(escaped) {
  return escaped.replace(RE, (m, rawBook, loc) => {
    if (!/^[123A-Z]/.test(rawBook.trim())) return m;            // books start with a capital
    const book = lookup.get(rawBook.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ')
      .replace(/^([123])(?=[a-z])/, '$1 '));
    if (!book) return m;
    if (NEEDS_VERSE.has(book) && !loc.includes(':')) return m;
    return `<a class="verse" href="${href(book, loc).replace(/&/g, '&amp;')}" target="_blank" rel="noopener">${m}</a>`;
  });
}
