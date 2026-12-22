// The two kinds of extra marks a told line can carry, and what each place does with them.
//
//   <laugh> <sigh> <breath>   sound tags. Only the Supertonic voice acts them out.
//   [[ ... ]]                 Grandma's own additions: "Mm", a small question, an added sentence.
//                             Everything that is not a translation of the book.
//
// Spoken: the [[ ]] marks go, the words stay; sound tags stay only for a voice that can act them.
// Read:   sound tags are shown as a small note; the words of the additions stay.
// Study:  both are gone, so German and English are plain translations of each other.
export const SOUND_TAGS = { laugh: 'laughs', sigh: 'sighs', breath: 'breathes in' };
const SFX = /<\s*(laugh|breath|sigh)\s*>/gi;
const EXTRA = /\[\[[\s\S]*?\]\]/g;
const CMD = /\[(?!\[)[^\]]*\]/g; // [wait] and the like
const tidy = t => t.replace(/\s+/g, ' ').replace(/\s+([,.;:!?…])/g, '$1').replace(/^[,;:\s]+/, '').trim();

export const hasMarks = t => /<\s*(laugh|breath|sigh)\s*>|\[\[/i.test(t || '');
export const unmark = t => (t || '').replace(/\[\[|\]\]/g, '');
export const noTags = t => (t || '').replace(SFX, ' ');
/** What is spoken: additions kept, marks removed, sound tags only if the voice can act them. */
export const forVoice = (t, keepTags) => tidy(keepTags ? unmark(t) : noTags(unmark(t))).replace(/\s*(<(?:laugh|breath|sigh)>)\s*/gi, ' $1 ').trim();
/** What the speech cloud and word lists show: words only. */
export const forEye = t => tidy(noTags(unmark(t)).replace(CMD, ' '));
/** What a study view shows: the book's own content only. May be empty. */
export const forStudy = t => tidy(noTags((t || '').replace(EXTRA, ' ')).replace(CMD, ' '));
/** Split a line into pieces for the read-along view: words, plus sound notes in full reading. */
export function pieces(t, study) {
  if (study) return forStudy(t).split(' ').filter(Boolean).map(w => ({ w }));
  const out = [];
  for (const tok of unmark(t).replace(CMD, ' ').split(/\s+/).filter(Boolean)) {
    const m = tok.match(/^<\s*(laugh|breath|sigh)\s*>$/i);
    if (m) out.push({ sfx: SOUND_TAGS[m[1].toLowerCase()] }); else out.push({ w: tok });
  }
  return out;
}

/** Study view in rows: the two tellings side by side, block by block (blocks are split by empty lines).
    Returns [indexInA, indexInB] pairs; null in a slot means no line there, [null, null] is a pause. */
export function pairRows(a, b) {
  const blocks = ls => {
    const out = [[]];
    ls.forEach((l, i) => { if (!l) { if (out[out.length - 1].length) out.push([]); } else if (forStudy(l)) out[out.length - 1].push(i); });
    return out.filter(x => x.length);
  };
  let A = blocks(a), B = blocks(b);
  if (A.length !== B.length) { A = [A.flat()]; B = [B.flat()]; }
  const rows = [];
  A.forEach((x, k) => {
    if (k) rows.push([null, null]);
    for (let i = 0; i < Math.max(x.length, B[k].length); i++) rows.push([x[i] ?? null, B[k][i] ?? null]);
  });
  return rows;
}
