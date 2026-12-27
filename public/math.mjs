export const slots = [
  ...[0.4, 0.6, 0.8, 0.9].map((m) => [10, m, 2]),
  ...[2, 3, 4, 5].map((d) => [10, 0.9, d]),
  ...[8, 10, 12].map((f) => [f, 0.9, 5]),
];
export const decode = (i) =>
  i < 128
    ? i
    : i < 192
      ? 2 * (64 + (i & 63))
      : i < 224
        ? 8 * (32 + (i & 31))
        : 16 * (32 + (i & 31));
export const encode = (us) => {
  if (!(us >= 0 && us <= 14)) throw Error("超出编码范围");
  let best = 0;
  for (let i = 1; i < 256; i++)
    if (Math.abs(decode(i) - us * 72) < Math.abs(decode(best) - us * 72))
      best = i;
  return best;
};
export const delta = (a, b) => (b - a + 65536) % 65536;
export function dft(x, k, n) {
  if (n < 2 || x.length !== n || !x.every(Number.isFinite))
    throw Error("缺样或非整周期，禁止推算");
  let re = 0,
    im = 0;
  x.forEach((v, j) => {
    let a = (2 * Math.PI * k * j) / n;
    re += v * Math.cos(a);
    im -= v * Math.sin(a);
  });
  return ((k === 0 || k * 2 === n ? 1 : 2) * Math.hypot(re, im)) / n;
}
export function series(f, m, dt) {
  if (![8, 10, 12].includes(f) || !(m >= 0 && m <= 1 && dt >= 2 && dt <= 5))
    throw Error("只支持 8、10、12 kHz，线性区 0 ≤ m ≤ 1，死区 2～5 μs");
  let n = 20 * f,
    arr = 36000 / f,
    width = (500 * (1 - m)) / f,
    step = 2400 / n,
    delay = decode(encode(dt));
  let rows = Array.from({ length: n }, (_, i) => {
    let idx = [0, 1600, 800].map((v) => (v + i * step) % 2400),
      cc = idx.map((k) =>
        Math.round((arr * (1 + m * Math.sin((Math.PI * k) / 1200))) / 2),
      );
    return { i, idx, cc, flag: 0 };
  });
  rows.forEach((r, i) => {
    r.next = rows[(i + 1) % n].cc;
    r.edges = r.cc.map((c, k) => {
      let a = arr - c,
        b = arr + c;
      return [
        a,
        2 * c > delay ? a + delay : null,
        b,
        2 * arr - c - r.next[k] > delay ? b + delay : null,
      ];
    });
  });
  return {
    f,
    m,
    dt,
    arr,
    width,
    step,
    delay,
    rows,
    risk:
      Math.abs(width - delay / 72) < 1e-8
        ? "临界"
        : width > delay / 72
          ? "有余量"
          : "存在风险",
  };
}
export function analyze(b) {
  const { rows, f, m, arr } = b;
  let valid =
    rows.length === f * 20 &&
    rows.every(
      (r, i) =>
        !r.flag &&
        r.i === i &&
        r.idx.length === 3 &&
        r.idx.every(
          (k, j) => k === ((i * 2400) / (20 * f) + 2400 - j * 800) % 2400,
        ) &&
        r.cc.length === 3 &&
        r.cc.every((c) => Number.isInteger(c) && c >= 0 && c <= arr),
    );
  let peak = valid
    ? dft(
        rows.map((r) => (r.cc[0] - r.cc[1]) / arr),
        1,
        f * 20,
      )
    : null;
  let ideal = (Math.sqrt(3) * m) / 2,
    problem = rows.filter((r, i) => {
      const edge = r.edges?.[0],
        next = rows[(i + 1) % rows.length]?.edges?.[0];
      return (
        !Array.isArray(edge) ||
        edge.length !== 4 ||
        !edge.every(
          (t, j) => Number.isInteger(t) && t >= 0 && (!j || t > edge[j - 1]),
        ) ||
        edge[0] >= 2 * arr ||
        !next ||
        edge[3] >= 2 * arr + next[0]
      );
    });
  let complete = valid && !problem.length;
  let gaps = complete
    ? rows.flatMap((r) => {
        let [a, b, c, d] = r.edges[0];
        return [(b - a) / 72, (d - c) / 72];
      })
    : [];
  let widths = complete
    ? rows.map((r) => (r.edges[0][2] - r.edges[0][1]) / 72)
    : [];
  let minimum = complete ? Math.min(...widths) : null;
  return {
    minimum,
    minimumIndex: widths.indexOf(minimum),
    minDead: complete ? Math.min(...gaps) : null,
    maxDead: complete ? Math.max(...gaps) : null,
    quality: complete ? "完整" : "未定",
    peak,
    ideal,
    error: ideal && valid ? ((peak - ideal) / ideal) * 100 : null,
    problem: problem.map((r) => r.i),
  };
}
