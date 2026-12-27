import test from "node:test";
import assert from "node:assert/strict";
import compile from "../compile.cjs";
import { series, analyze } from "../public/math.mjs";
test("isolated C, new input, invalid constructs, overflow", async () => {
  for (let [f, d, want] of [
    [10000, 75, 75],
    [12500, 35, 28],
    [10000, 63, 63],
  ]) {
    const v = await compile(
      "int run(void){int f=" + f + ",d=" + d + ";return 1000000/f*d/100;}",
    );
    assert.equal(v.text, "返回值 " + want);
  }
  assert.match((await compile("#include <stdio.h>")).text, /禁用/);
  assert.match(
    (await compile("int run(void){volatile int x = 2147483647;return x+1;}"))
      .text,
    /异常/,
  );
  assert.match(
    (await compile("int run(void){int a[800000];a[0]=1;return a[0];}")).text,
    /异常/,
  );
});
test("measure extrema, exclude questionable timing, model does not invent a measurement", () => {
  let b = series(10, 0.8, 2),
    a = analyze(b);
  assert.equal(a.minimum, 8);
  assert.equal(a.maxDead, 2);
  assert.equal(a.minDead, 2);
  assert.equal(analyze(series(10, 0.9, 5)).minimum, null);
  b.rows[3].flag = 512;
  assert.equal(analyze(b).minimum, null);
  assert.equal(analyze(series(12, 0.9, 5)).quality, "未定");
});
test("a missing index cannot look complete", () => {
  let b = series(10, 0.8, 2);
  b.rows[15].idx[0]++;
  assert.equal(analyze(b).quality, "未定");
});
