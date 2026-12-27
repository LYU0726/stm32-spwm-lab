import test from "node:test";
import assert from "node:assert/strict";
import { series, analyze } from "../public/math.mjs";
import { parse } from "../public/serial.mjs";
function frame({ reset = false, stage = 18, m = 8, dt = 2 } = {}) {
  const b = series(10, m / 10, dt);
  return [
    "V1,10," + m + "," + dt + "," + stage,
    "BEGIN,1,200",
    ...b.rows.map((r) =>
      [
        r.i,
        r.idx[0],
        ...r.cc,
        ...r.edges[0].map(
          (t) => ((reset ? 0 : 7200 * r.i) + t + 65000) % 65536,
        ),
        0,
      ].join(","),
    ),
    "END,1",
  ].join("\n");
}
test("reset timestamps are not evidence even with intact sequence numbers", () => {
  const bad = analyze(parse(frame({ reset: true })));
  assert.equal(bad.quality, "未定");
  assert.equal(bad.peak, null);
  assert.equal(bad.minimum, null);
});
test("a late N rise can follow the period end before the next N fall", () => {
  const b = parse(frame({ m: 9, dt: 5 }));
  const late = b.rows.filter(
    (r, i) =>
      r.edges[0][3] > 7200 &&
      r.edges[0][3] < 7200 + b.rows[(i + 1) % 200].edges[0][0],
  );
  assert(late.length > 0);
  assert(late.every((r) => !r.flag));
});
test("stage 15 can replay a complete raw batch with wraparound", () => {
  const b = parse(frame({ stage: 15 }));
  assert.equal(analyze(b).quality, "完整");
  assert.equal(analyze(b).minimum, 8);
});
test("incomplete or reversed edges must not yield a minimum", () => {
  for (const bad of [[], [5, 4, 8, 9], [1, 2, 3, NaN]]) {
    const b = series(10, 0.8, 2);
    b.rows[3].edges[0] = bad;
    assert.equal(analyze(b).quality, "未定");
    assert.equal(analyze(b).minimum, null);
  }
});
