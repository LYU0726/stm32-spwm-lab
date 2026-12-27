import { parse } from "./serial.mjs";
const object = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const string = (value) => typeof value === "string";
function requireValid(condition) {
  if (!condition) throw Error("校验失败或版本不兼容，请先导出本页再刷新。");
}
function checkBatch(b) {
  requireValid(
    object(b) &&
      [8, 10, 12].includes(b.f) &&
      b.arr === 36000 / b.f &&
      Number.isFinite(b.m) &&
      Number.isFinite(b.dt) &&
      Array.isArray(b.rows) &&
      b.rows.length > 0 &&
      b.rows.length <= 240,
  );
  for (const r of b.rows) {
    requireValid(
      Number.isInteger(r?.i) &&
        Number.isInteger(r.flag) &&
        [r.idx, r.cc].every(
          (v) =>
            Array.isArray(v) && v.length === 3 && v.every(Number.isInteger),
        ),
    );
    requireValid(
      Array.isArray(r.edges) &&
        [1, 3].includes(r.edges.length) &&
        r.edges.every(
          (e) =>
            Array.isArray(e) &&
            e.length === 4 &&
            e.every((x) => x === null || Number.isFinite(x)),
        ),
    );
  }
}
export async function makeBackup(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
  return { format: 1, value, hash };
}
export function archiveSession({ validLocation, write }) {
  const previews = new Map();
  function stage(source, body) {
    previews.delete(source);
    const v = structuredClone(body);
    requireValid(
      object(v) &&
        validLocation(v) &&
        string(v.notes) &&
        string(v.code) &&
        object(v.marks),
    );
    for (const name of ["wires", "trash", "conflicts", "mergedNotes"]) {
      if (name === "mergedNotes" && v[name] === undefined) continue;
      requireValid(Array.isArray(v[name]) && v[name].every(string));
    }
    for (const name of [
      "records",
      "attempts",
      "answers",
      "refs",
      "talks",
      "conversations",
    ])
      requireValid(Array.isArray(v[name]) && v[name].every(object));
    requireValid(Array.isArray(v.trials) && v.trials.every(Array.isArray));
    if (v.positions)
      requireValid(
        Array.isArray(v.positions) &&
          v.positions.length === 3 &&
          v.positions.every(
            (x) =>
              Array.isArray(x) && x.length === 2 && x.every(Number.isFinite),
          ),
      );
    for (const [index, r] of v.records.entries()) {
      requireValid(
        r.id === "R" + String(index + 1).padStart(3, "0") &&
          ["仿真", "示例", "理论", "人工", "实测", "异常"].includes(r.source) &&
          string(r.raw) &&
          string(r.predict),
      );
      if (["示例", "实测"].includes(r.source)) {
        const decoded = parse(r.raw);
        requireValid(
          JSON.stringify(r.b?.rows?.map((x) => [x.i, x.idx, x.cc, x.edges])) ===
            JSON.stringify(
              decoded.rows.map((x) => [x.i, x.idx, x.cc, x.edges]),
            ),
        );
        r.b = decoded;
      }
      if (r.b) checkBatch(r.b);
      else requireValid(["理论", "人工", "异常"].includes(r.source));
    }
    requireValid(!v.current || v.records.some((r) => r.id === v.current));
    delete v.error;
    previews.set(source, v);
    return structuredClone(v);
  }
  return {
    clear(source) {
      previews.delete(source);
    },
    async file(file) {
      previews.delete("file");
      requireValid(file.size <= 32000000);
      const data = JSON.parse(await file.text());
      if (data.format === "lighttrace-notes-1") {
        requireValid(string(data.notes) && data.notes.length <= 10000);
        return { notes: data.notes };
      }
      requireValid(
        data.format === 1 && data.hash === (await makeBackup(data.value)).hash,
      );
      return stage("file", data.value);
    },
    preview(value) {
      return stage("dialog", value);
    },
    async restore(source) {
      const chosen = previews.get(source);
      requireValid(chosen);
      await write(chosen);
      previews.clear();
      return chosen;
    },
  };
}
