import { parse } from "../public/serial.mjs";
import test from "node:test";
import assert from "node:assert/strict";
const rows = Array.from({ length: 200 }, (_, i) =>
  [i, i * 12, 1800, 500, 3100, 65500, 108, 3708, 3852, 0].join(","),
);
const make = (r) => ["V1,10,8,2,18", "BEGIN,1,200", ...r, "END,1"].join("\n");
test("serial raw ticks wrap, flags, rejection", () => {
  let b = parse(make(rows));
  assert.deepEqual(b.rows[0].edges[0], [1800, 1944, 5544, 5688]);
  assert.throws(() => parse(make(rows.slice(1))));
  assert.throws(() => parse(make(rows.toReversed())));
  assert.throws(() => parse("ERR"));
  let bad = rows.slice();
  bad[0] = bad[0].slice(0, -1) + "512";
  assert(bad && parse(make(bad)).rows[0].flag);
});
