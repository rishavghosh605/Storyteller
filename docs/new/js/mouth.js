// Which mouth picture to show. Loudness decides how far she opens; the word decides whether it is round.

/** loud: 0..1 against the loudest part of the sentence. prev: the shape now showing. */
export function mouthShape(loud, prev, round) {
  // A little give around each step, so a level sitting on a border does not flicker.
  const open = loud > (prev ? 0.10 : 0.16);
  if (!open) return '';
  if (round) return 'o';
  return loud > (prev === 'open2' ? 0.55 : 0.66) ? 'open2' : 'open1';
}
export const isRound = word => /[ouöü]/i.test((word || '').match(/[aeiouäöü]+/i)?.[0] || '');
/** Rough syllable count: one opening of the mouth for each. */
export const syllables = word => Math.max(1, ((word || '').match(/[aeiouyäöü]+/gi) || []).length);

/** How loud each 20 ms of a clip is, 0..1 against its own loud parts, so a soft voice still moves her mouth. */
export function envelope(data, sampleRate) {
  const step = Math.max(1, Math.round(sampleRate * 0.02)), out = [];
  for (let i = 0; i < data.length; i += step) {
    let sum = 0; const end = Math.min(data.length, i + step);
    for (let k = i; k < end; k++) sum += data[k] * data[k];
    out.push(Math.sqrt(sum / (end - i)));
  }
  const top = [...out].sort((a, b) => a - b)[Math.floor(out.length * 0.95)] || 1;
  return out.map(v => Math.min(1, v / Math.max(top, 0.02)));
}
