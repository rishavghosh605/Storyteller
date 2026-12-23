import { REVIEWED, fingerprint } from './reviewed.js';
// The extra marks a told line can carry, and what each place does with them.
//
//   [[ ... ]]   Grandma's own additions: "Mm", a small question, an added sentence.
//               Everything that is not a translation of the book.
//
// Spoken and read: the [[ ]] marks go, the words stay.
// Study:           the additions are gone, so German and English are plain translations of each other.
// Sound tags (<laugh> <sigh> <breath>) are no longer used; texts saved with them still have them removed.
const SFX = /<\s*(laugh|breath|sigh)\s*>/gi;
const EXTRA = /\[\[[\s\S]*?\]\]/g;
const CMD = /\[(?!\[)[^\]]*\]/g; // [wait] and the like
const tidy = t => t.replace(/\s+/g, ' ').replace(/\s+([,.;:!?…])/g, '$1').replace(/^[,;:\s]+/, '').trim();

export const hasMarks = t => /<\s*(laugh|breath|sigh)\s*>|\[\[/i.test(t || '');
export const unmark = t => (t || '').replace(/\[\[|\]\]/g, '');
export const noTags = t => (t || '').replace(SFX, ' ');
/** What is spoken: additions kept, marks and old sound tags removed. */
export const forVoice = t => tidy(noTags(unmark(t)));
/** What the speech cloud and word lists show: words only. */
export const forEye = t => tidy(noTags(unmark(t)).replace(CMD, ' '));
/** What a study view shows: the book's own content only. May be empty. */
export const forStudy = t => tidy(noTags((t || '').replace(EXTRA, ' ')).replace(CMD, ' '));
/** Split a line into words for the read-along view. */
export function pieces(t, study) {
  return (study ? forStudy(t) : forEye(t)).split(' ').filter(Boolean).map(w => ({ w }));
}

// One sentence of one language is often two in the other, so sentences cannot be paired by number.
// Instead they are matched by shared words (the part's own word list, names, a few small words)
// and by length (after Gale and Church): one to one where that fits, else one beside two,
// or alone when she says something only in one language.
const MOVES = [[1, 1, 0], [1, 2, 2.4], [2, 1, 2.4], [2, 2, 4.4], [1, 0, 3], [0, 1, 3]]; // taken from a, from b, penalty
const SMALL = 'und and,aber but,oder or,nicht not,kein no never,sie she they her,er he,es it,wir we,du you,ich i,ist is,sind are,hier here,da there,dann then,jetzt now,was what,wer who,wie how like,ein a an one,zwei two,auch too also,noch still,immer always,nur only,mit with,aus of from,auf on,unter under,ganz all very,so such,wieder again,mein my,schön lovely beautiful nice,viel much many,klein small little,groß big great,alt old,neu new,komm come,schau look,nun now,denn because,ihr her you their,die the,der the,das the that';
const tokens = t => t.toLowerCase().match(/\p{L}+/gu) || [];
// words: { 'städte (die stadt)': 'cities' }, as saved with each part
function lexicon(words) {
  const map = new Map();
  const add = (de, en) => { if (!map.has(de)) map.set(de, new Set()); for (const w of tokens(en)) map.get(de).add(w); };
  for (const pair of SMALL.split(',')) { const [de, ...en] = pair.split(' '); add(de, en.join(' ')); }
  for (const [de, en] of Object.entries(words || {})) add(tokens(de)[0] || '', String(en).replace(/\b(a|an|the|to|in|of)\b/gi, ''));
  return map;
}
function align(a, b, lex, aIsGerman) {
  const shared = (x, y) => {
    const de = tokens((aIsGerman ? x : y).join(' ')), en = new Set(tokens((aIsGerman ? y : x).join(' ')));
    let n = 0;
    for (const w of de) {
      const hit = [...(lex.get(w) || [w])].find(t => en.has(t));
      if (hit) { en.delete(hit); n += w.length > 3 ? 1 : 0.5; } // each English word counts once
    }
    return n;
  };
  const sum = ls => ls.reduce((n, t) => n + t.length, 0);
  const ratio = sum(b) / (sum(a) || 1) || 1;
  const cost = (x, y) => {
    // A line alone costs less when it sounds like her own aside ("Ahh, I'd keep it too.").
    if (!x.length || !y.length) return /^(oh|ahh|hmm|well|do you|now what|isn't)\b/i.test((aIsGerman ? y : x).join(' ')) ? -1.5 : 0;
    const la = sum(x) * ratio, lb = sum(y);
    const asks = ls => ls.join(' ').split('?').length - 1;
    return (lb - la) ** 2 / (2 * 6.8 * ((la + lb) / 2 + 1)) + 1.5 * Math.abs(asks(x) - asks(y)) - 1.2 * shared(x, y);
  };
  const best = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(null));
  best[0][0] = { total: 0 };
  for (let i = 0; i <= a.length; i++) for (let k = 0; k <= b.length; k++) {
    if (!best[i][k]) continue;
    for (const [da, db, penalty] of MOVES) {
      if (i + da > a.length || k + db > b.length) continue;
      const total = best[i][k].total + penalty + cost(a.slice(i, i + da), b.slice(k, k + db));
      if (!best[i + da][k + db] || total < best[i + da][k + db].total) best[i + da][k + db] = { total, da, db };
    }
  }
  const out = [];
  for (let i = a.length, k = b.length; i || k;) {
    const { da, db } = best[i][k];
    i -= da; k -= db;
    out.unshift([i, da, k, db]);
  }
  return out;
}

/** Study view in rows: the two tellings side by side, block by block (blocks are split by empty lines).
    Each row is [indexesInA, indexesInB]; a row with both empty is a pause. */
export function pairRows(a, b, { words, paired, aIsGerman = true } = {}) {
  const checked = REVIEWED[fingerprint(...(aIsGerman ? [a, b] : [b, a]))];
  if (checked) return checked.map(([de, en]) => (aIsGerman ? [de, en] : [en, de]));
  const lex = lexicon(words);
  const blocks = ls => {
    const out = [[]];
    ls.forEach((l, i) => { if (!l) { if (out[out.length - 1].length) out.push([]); } else if (forStudy(l)) out[out.length - 1].push(i); });
    return out.filter(x => x.length);
  };
  let A = blocks(a), B = blocks(b);
  // Written line for line: line n tells line n, so there is nothing to guess.
  const level = paired && A.length === B.length && A.every((x, k) => x.length === B[k].length);
  if (A.length !== B.length) { A = [A.flat()]; B = [B.flat()]; }
  const rows = [];
  A.forEach((x, k) => {
    if (k) rows.push([[], []]);
    const y = B[k] || [];
    if (level) { x.forEach((i, n) => rows.push([[i], [y[n]]])); return; }
    for (const [i, da, j, db] of align(x.map(n => forStudy(a[n])), y.map(n => forStudy(b[n])), lex, aIsGerman)) rows.push([x.slice(i, i + da), y.slice(j, j + db)]);
  });
  return rows;
}
