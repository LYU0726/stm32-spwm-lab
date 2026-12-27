import test from "node:test";
import assert from "node:assert/strict";
import { series } from "../public/math.mjs";
import {
  confirmedConfig,
  receive,
  qualifies,
  append,
} from "../public/evidence.mjs";
const header = "V1,10,8,2,18",
  cfg = confirmedConfig([10, 0.8, 2], header, header);
const raw = [
  header,
  "BEGIN,1,200",
  ...series(10, 0.8, 2).rows.map((r) =>
    [
      r.i,
      r.idx[0],
      ...r.cc,
      ...r.edges[0].map((t) => (r.i * 7200 + t) % 65536),
      0,
    ].join(","),
  ),
  "END,1",
].join("\n");
const state = () => ({
  predict: "先预测",
  records: [],
  wires: [],
  boardRev: "合成测试板",
  equipment: "软件时基",
});
test("capture gate rejects wrong echo, wrong stage, missing provenance and changed header", () => {
  assert.equal(confirmedConfig([10, 0.8, 2], header, "V1,10,8,2,17"), null);
  assert.equal(confirmedConfig([10, 0.6, 2], header, header), null);
  assert.equal(
    confirmedConfig([10, 0.8, 2], "V1,10,8,2,15", "V1,10,8,2,15"),
    null,
  );
  const r = receive(raw, cfg);
  assert(!qualifies(r, "实测"));
  const s = state();
  const full = append(s, r);
  assert(qualifies(full, "实测"));
  assert(!qualifies({ ...full, confirmation: null }, "实测"));
  assert(
    !qualifies({ ...full, raw: raw.replace(header, "V1,10,6,2,18") }, "实测"),
  );
  assert(!qualifies(receive(raw, null), "实测"));
  assert.equal(
    receive(raw.replace(header, "V1,10,6,2,18"), cfg).source,
    "异常",
  );
});
test("file stays example, replay cannot consume retest, duplicate and flagged samples cannot count", () => {
  const s = state();
  s.parent = "R005";
  const r = append(s, receive(raw));
  assert.equal(r.source, "示例");
  assert(!r.parent);
  assert.equal(s.parent, "R005");
  s.predict = "再测";
  assert.throws(() => append(s, receive(raw.replaceAll("\n", "\r\n"))), /重复/);
  const bad = receive(raw.replace(",0\n1,", ",512\n1,"), cfg);
  const item = append(state(), bad);
  assert(!qualifies(item, "实测"));
  assert(item.b);
  assert(item.raw.includes("512"));
});
