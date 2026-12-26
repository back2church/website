// German verse numbering (Elberfelder, Hebrew counting) for the NDÜ.
// The files in data/ count like English Bibles; the reader, the verse tooltip and the Notion sync
// convert them with this script, so build-bibel.mjs and the files stay as they are.
// Old Testament from https://github.com/openscriptures/morphhb (wlc/VerseMap.xml), New Testament checked
// against the Elberfelder on bible.com.
(() => {
  // "book chapter:from-to>germanChapter:germanFrom"
  const MOVES = '01 31:55>32:1,32:1-32>32:2;02 8:1-4>7:26,8:5-32>8:1,22:1>21:37,22:2-31>22:1;03 6:1-7>5:20,6:8-30>6:1;04 16:36-50>17:1,17:1-13>17:16,29:40>30:1,30:1-16>30:2;05 12:32>13:1,13:1-18>13:2,22:30>23:1,23:1-25>23:2,29:1>28:69,29:2-29>29:1;09 21:1-15>21:2,23:29>24:1,24:1-22>24:2;10 18:33>19:1,19:1-43>19:2;11 4:21-34>5:1,5:1-18>5:15,22:44-53>22:45;12 11:21>12:1,12:1-21>12:2;13 6:1-15>5:27,6:16-81>6:1,12:5-40>12:6;14 2:1>1:18,2:2-18>2:1,14:1>13:23,14:2-15>14:1;16 4:1-6>3:33,4:7-23>4:1,9:38>10:1,10:1-39>10:2;18 41:1-8>40:25,41:9-34>41:1;21 5:1>4:17,5:2-20>5:1;22 6:13>7:1,7:1-13>7:2;23 9:1>8:23,9:2-21>9:1,64:1>63:19,64:2-12>64:1;24 9:1>8:23,9:2-26>9:1;26 20:45-49>21:1,21:1-32>21:6;27 4:1-3>3:31,4:4-37>4:1,5:31>6:1,6:1-28>6:2;28 1:10-11>2:1,2:1-23>2:3,11:12>12:1,12:1-14>12:2,13:16>14:1,14:1-9>14:2;29 2:28-32>3:1,3:1-21>4:1;32 1:17>2:1,2:1-10>2:2;33 5:1>4:14,5:2-15>5:1;34 1:15>2:1,2:1-13>2:2;38 1:18-21>2:1,2:1-13>2:5;39 4:1-6>3:19;47 13:13-14>13:12';
  // Psalms whose superscription is verse 1 (or verses 1 and 2): "psalm:verses"
  const TITLES = '3:1 4:1 5:1 6:1 7:1 8:1 9:1 12:1 18:1 19:1 20:1 21:1 22:1 30:1 31:1 34:1 36:1 38:1 39:1 40:1 41:1 42:1 44:1 45:1 46:1 47:1 48:1 49:1 51:2 52:2 53:1 54:2 55:1 56:1 57:1 58:1 59:1 60:2 61:1 62:1 63:1 64:1 65:1 67:1 68:1 69:1 70:1 75:1 76:1 77:1 80:1 81:1 83:1 84:1 85:1 88:1 89:1 92:1 102:1 108:1 140:1 142:1 13:1';
  // German verse numbers that the NDÜ has inside another verse: "book chapter:verse>chapter:verse"
  const ALIAS = '04 25:19>26:1;09 21:1>20:42;11 22:44>22:43;13 12:5>12:4;66 12:18>13:1';

  const moves = {}, titles = {}, alias = {};
  for (const part of MOVES.split(';')) {
    const [id, runs] = part.split(' '), map = moves[id] = new Map();
    for (const run of runs.split(',')) {
      const [, c, a, z, dc, da] = /^(\d+):(\d+)(?:-(\d+))?>(\d+):(\d+)$/.exec(run);
      for (let v = +a; v <= +(z || a); v++) map.set(c + ':' + v, [+dc, +da + v - a]);
    }
  }
  for (const t of TITLES.split(' ')) { const [c, n] = t.split(':'); titles[c] = +n; }
  for (const a of ALIAS.split(';')) { const [id, pair] = a.split(' '), [from, to] = pair.split('>'); alias[id + ' ' + from] = to.split(':').map(Number); }

  // Where an English-numbered verse sits in German numbering: [chapter, verse].
  function target(id, c, v) {
    if (id === '19' && titles[c]) return [c, c === 13 ? (v === 6 ? 6 : v + 1) : v + titles[c]];
    return moves[id]?.get(c + ':' + v) || [c, v];
  }

  // One book file ({chapter: {t, v:[[verse, text]], n:[[verses, label, text]]}}) in German numbering.
  // A psalm superscription that counts as a verse gets ch.tn ("1" or "1–2") and ch.first (first verse after it).
  function book(id, data) {
    const out = {}, chapter = c => out[c] || (out[c] = {v: []});
    const source = Object.keys(data).map(Number).sort((a, b) => a - b);
    for (const c of source) {
      const ch = data[c];
      if (ch.t) {
        const d = chapter(target(id, c, ch.v[0][0])[0]), n = id === '19' && titles[c];
        d.t = ch.t;
        if (n) { d.tn = n > 1 ? '1–' + n : '1'; d.titles = n; }
      }
      for (const [v, text] of ch.v) {
        const [dc, dv] = target(id, c, v), list = chapter(dc).v, same = list.find(x => x[0] === dv);
        if (same) same[1] += ' ' + text; else list.push([dv, text]);
      }
    }
    for (const ch of Object.values(out)) ch.v.sort((a, b) => a[0] - b[0]);
    for (const c of source) for (const [on, label, text] of data[c].n || []) {
      if (/^(Verszählung|Entspricht hebräisch)/.test(text)) continue;   // about the English numbering
      const at = on.map(v => v ? target(id, c, v) : [target(id, c, data[c].v[0][0])[0], 0]), dc = at[0][0];
      const num = v => { const [x, y] = target(id, c, +v); return x === dc ? String(y) : x + ',' + y; };
      const renumber = s => s.replace(/\d+/g, num);
      const note = text.replace(/ Versnummern wie NASB \([^)]*\)\./, '').replace(/\bV\. \d+(?:–\d+)?/g, m => 'V. ' + renumber(m.slice(3)));
      (chapter(dc).n ||= []).push([[...new Set(at.filter(x => x[0] === dc).map(x => x[1]))],
        label.startsWith('V. ') ? 'V. ' + renumber(label.slice(3)) : label, note]);
    }
    return out;
  }

  // index.json in German numbering: Joel has 4 chapters and Maleachi 3.
  const CHAPTERS = {'29': {4: 3, 3: 2}, '39': {3: 3}};   // German chapter → English chapter it needs
  const COUNT = {'29': 4, '39': 3};
  function index(books) {
    return books.map(b => {
      if (!COUNT[b.id]) return b;
      const list = have => Array.from({length: COUNT[b.id]}, (_, i) => i + 1).filter(c => have.includes(CHAPTERS[b.id][c] || c));
      return {...b, count: COUNT[b.id], have: list(b.have), done: list(b.done)};
    });
  }

  // The verse that holds German verse [c, v] (almost always itself).
  const resolve = (id, c, v) => alias[id + ' ' + c + ':' + v] || [c, v];

  globalThis.ndueNumbering = {book, index, resolve, target};
})();
