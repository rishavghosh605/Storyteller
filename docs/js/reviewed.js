// Rows for Study view that were read and set by hand, for parts written before texts came line for line.
// Keyed by a fingerprint of the two tellings: if a text changes, its entry is simply no longer used.
// Line numbers only; no words of any book.
export const fingerprint = (de, en) => { let h = 5381; const t = de.join('\n') + '|' + en.join('\n'); for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
export const REVIEWED = {
  'tjxcic': [[[0],[0]],[[1],[1]],[[2],[2]],[[3],[3]],[[4],[4]],[[],[]],[[6],[6]],[[7],[7]],[[8],[8]],[[9],[9]],[[10],[10]],[[11,12],[11]],[[13],[12]],[[],[13]],[[],[]],[[15],[15]],[[16],[16]],[[17],[17]],[[18],[18]],[[19],[19]],[[20],[20]],[[21],[21]],[[],[]],[[23],[23]],[[24],[24]],[[25],[25]],[[],[26]]], // part 6
  '12rga1y': [[[0],[0]],[[1],[1]],[[2],[2]],[[3],[3]],[[4],[4]],[[5],[5]],[[],[]],[[7],[7]],[[8],[8]],[[9],[9]],[[10],[10]],[[11],[11]],[[12],[12]],[[],[]],[[14],[14]],[[15],[15]],[[16],[16]],[[17],[17]],[[18],[18]],[[19],[19]],[[20],[20]],[[],[21]],[[],[22]],[[21],[]]], // part 17
};
