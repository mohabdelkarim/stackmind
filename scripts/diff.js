/** Minimal line-based unified diff (LCS). Kit files are small, so O(n*m) is fine. */
export function unifiedDiff(rel, before, after, context = 3) {
  const split = (t) => (t == null ? [] : t.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n'));
  const a = split(before);
  const b = split(after);
  const len = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
    }
  }

  const ops = [];
  for (let i = 0, j = 0; i < a.length || j < b.length; ) {
    if (i < a.length && j < b.length && a[i] === b[j]) ops.push([' ', a[i++], i, ++j]);
    else if (i < a.length && (j >= b.length || len[i + 1][j] >= len[i][j + 1])) ops.push(['-', a[i++], i, j]);
    else ops.push(['+', b[j++], i, j]);
  }

  const out = [`--- a/${rel}`, `+++ b/${rel}`];
  let end = 0;
  for (let k = 0; k < ops.length; k += 1) {
    if (ops[k][0] === ' ' || k < end) continue;
    const start = Math.max(end, k - context);
    end = k;
    for (let m = k; m < ops.length && m <= end + context * 2; m += 1) if (ops[m][0] !== ' ') end = m;
    end = Math.min(ops.length, end + context + 1);
    const hunk = ops.slice(start, end);
    const olds = hunk.filter((o) => o[0] !== '+');
    const news = hunk.filter((o) => o[0] !== '-');
    out.push(`@@ -${olds[0]?.[2] ?? 0},${olds.length} +${news[0]?.[3] ?? 0},${news.length} @@`);
    out.push(...hunk.map((o) => o[0] + o[1]));
  }
  return out.join('\n');
}
