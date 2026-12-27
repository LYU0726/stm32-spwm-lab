import { series, delta } from "./math.mjs";
export function parse(raw) {
  let lines = raw.trim().split(/\r?\n/),
    v = lines.shift(),
    begin = lines.shift(),
    end = lines.pop();
  if (
    !/^V1,(8|10|12),(4|6|8|9),[2-5],1[5678]$/.test(v) ||
    !/^BEGIN,\d+,\d+$/.test(begin)
  )
    throw Error("帧头或版本不符");
  let [, f, m, d] = v.split(",").map(Number),
    [, id, count] = begin.split(","),
    b = series(f, m / 10, d);
  if (end !== "END," + id || +count !== f * 20 || lines.length !== +count)
    throw Error("批次或帧数不符");
  let previous;
  b.rows = lines.map((l, i) => {
    if (!/^\d+(,\d+){9}$/.test(l)) throw Error("字段缺失");
    let [seq, k, a, c, e, nf, pr, pf, nr, flag] = l.split(",").map(Number);
    if (
      seq !== i ||
      k !== b.step * i ||
      [a, c, e].some((x) => x > b.arr) ||
      [nf, pr, pf, nr, flag].some((x) => x > 65535)
    )
      throw Error("错序或越界");
    let t = b.arr - a,
      x = t + delta(nf, pr),
      y = x + delta(pr, pf),
      z = y + delta(pf, nr);
    // TIM3 runs freely. Consecutive N falls are separated by a period
    // plus the change in the compare-derived offset, modulo 65536.
    if (previous && delta(previous.nf, nf) !== 2 * b.arr + t - previous.t)
      flag |= 16384;
    previous = { nf, t };
    if (t >= x || x >= y || y >= z) flag |= 32768;
    return {
      i,
      idx: [k, (k + 1600) % 2400, (k + 800) % 2400],
      cc: [a, c, e],
      edges: [[t, x, y, z]],
      flag,
    };
  });
  b.rows.forEach((row, i) => {
    const next = b.rows[(i + 1) % b.rows.length];
    if (row.edges[0][3] >= 2 * b.arr + next.edges[0][0]) row.flag |= 32768;
  });
  return b;
}
