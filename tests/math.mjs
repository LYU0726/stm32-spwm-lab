import test from "node:test";
import assert from "node:assert/strict";
import {
  series,
  dft,
  encode,
  decode,
  analyze,
  delta,
  slots,
} from "../public/math.mjs";
let near = (a, b, tol = 1e-8) => assert(Math.abs(a - b) < tol, a + " vs " + b);
test("period, width, phases and active compares", () => {
  for (const [f, n, w] of [
    [8, 160, 6.25],
    [10, 200, 5],
    [12, 240, 25 / 6],
  ]) {
    let b = series(f, 0.9, 5);
    near(b.width, w);
    assert.equal(b.rows.length, n);
    assert.deepEqual(b.rows[0].idx, [0, 1600, 800]);
    assert.deepEqual(b.rows.at(-1).next, b.rows[0].cc);
    b.rows.forEach(({ cc, idx }, j) => {
      for (let k = 0; k < 3; k++) {
        near(
          cc[k] / b.arr,
          0.5 + 0.45 * Math.sin(2 * Math.PI * (j / n - k / 3)),
          0.00018,
        );
        assert.equal(idx[k], ((2400 * j) / n + 2400 - 800 * k) % 2400);
      }
    });
    assert.equal(b.risk, f === 8 ? "有余量" : f === 10 ? "临界" : "存在风险");
  }
  near(series(10, 0.8, 2).width, 10);
  assert.throws(() => series(10, 1.1, 2));
  assert.throws(() => series(7, 0.5, 2));
});
test("dead time and counter wrap", () => {
  assert.equal(encode(2), 136);
  assert.equal(encode(5), 205);
  assert.equal(encode(3), 172);
  assert.equal(encode(4), 196);
  assert.deepEqual(
    [127, 128, 191, 192, 223, 224, 255].map(decode),
    [127, 128, 254, 256, 504, 512, 1008],
  );
  assert.equal(delta(65530, 4), 10);
});
test("harmonics and missing samples", () => {
  let x = Array.from(
    { length: 200 },
    (_, i) =>
      0.7 * Math.cos((Math.PI * i) / 100 + 0.23) +
      0.2 * Math.sin((3 * Math.PI * i) / 100),
  );
  near(dft(x, 1, 200), 0.7);
  near(dft(x, 3, 200), 0.2);
  assert.throws(() => dft(x.slice(1), 1, 200));
  for (let m of [0.4, 0.6, 0.8, 0.9])
    near(analyze(series(10, m, 2)).peak, (Math.sqrt(3) * m) / 2, 0.0001);
});
test("overcapture, loss and matrix", () => {
  let b = series(10, 0.8, 2);
  assert.equal(analyze(b).quality, "完整");
  b.rows[2].flag = 1;
  assert.equal(analyze(b).quality, "未定");
  b.rows.pop();
  assert.equal(analyze(b).peak, null);
  assert.equal(slots.length, 11);
  assert.equal(new Set(slots.map(String)).size, 9);
});
