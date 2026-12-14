// Fastest Top-10 Word Frequency Sprint in Node
// make.fun entry for u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636
//
// Single pass over the raw bytes: words are runs of a-z. Each word is
// hashed incrementally while scanning and counted in an open-addressing
// table keyed by (hash, length) with an exact byte comparison on every
// probe hit, so hash collisions never merge distinct words and no
// string is allocated per occurrence. Only the winning words are ever
// turned into strings. Ties break by ascending byte order, a word
// that begins another coming first.

const fs = require('fs');
const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const caseName = fs.readdirSync(inputDir)[0];
const buf = fs.readFileSync(inputDir + '/' + caseName);

const CAP = 1 << 18;
const MASK = CAP - 1;
const hashes = new Uint32Array(CAP);
const starts = new Int32Array(CAP);
const lens = new Int32Array(CAP);
const counts = new Int32Array(CAP);

let i = 0;
const n = buf.length;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) { i++; continue; }
  const start = i;
  let h = 0;
  while (i < n && (c = buf[i]) >= 97 && c <= 122) {
    h = (Math.imul(h, 31) + c) | 0;
    i++;
  }
  const len = i - start;
  const hu = h >>> 0;
  let idx = hu & MASK;
  for (;;) {
    if (counts[idx] === 0) {
      hashes[idx] = hu;
      starts[idx] = start;
      lens[idx] = len;
      counts[idx] = 1;
      break;
    }
    if (hashes[idx] === hu && lens[idx] === len) {
      let same = true;
      const st = starts[idx];
      for (let k = 0; k < len; k++) {
        if (buf[st + k] !== buf[start + k]) { same = false; break; }
      }
      if (same) { counts[idx]++; break; }
    }
    idx = (idx + 1) & MASK;
  }
}

function lexCmp(a, b) {
  const la = lens[a], lb = lens[b];
  const sa = starts[a], sb = starts[b];
  const m = la < lb ? la : lb;
  for (let k = 0; k < m; k++) {
    const d = buf[sa + k] - buf[sb + k];
    if (d) return d;
  }
  return la - lb;
}

// Keep the best ten in order; most distinct words are rejected by a
// single count comparison against the current tenth place.
const top = [];
for (let idx = 0; idx < CAP; idx++) {
  const cnt = counts[idx];
  if (!cnt) continue;
  if (top.length === 10 && cnt < counts[top[9]]) continue;
  let pos = top.length;
  while (pos > 0 &&
         (counts[top[pos - 1]] < cnt ||
          (counts[top[pos - 1]] === cnt && lexCmp(top[pos - 1], idx) > 0))) {
    pos--;
  }
  top.splice(pos, 0, idx);
  if (top.length > 10) top.length = 10;
}

let out = '';
for (const idx of top) {
  out += buf.toString('latin1', starts[idx], starts[idx] + lens[idx]) +
         ' ' + counts[idx] + '\n';
}
fs.writeFileSync(outputDir + '/' + caseName.slice(0, -2) + 'out', out);
