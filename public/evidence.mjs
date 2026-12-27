import { parse } from "./serial.mjs";
import { analyze } from "./math.mjs";

export function confirmedConfig(target, ack, read) {
  if (
    !target ||
    ack !== read ||
    !/^V1,(8|10|12),(4|6|8|9),[2-5],1[678]$/.test(read)
  )
    return null;
  const [f, m, d] = target;
  return read.startsWith(["V1", f, Math.round(m * 10), d, ""].join(","))
    ? { ack, read, target: [...target] }
    : null;
}
function matches(raw, confirmation) {
  const c = confirmation;
  return (
    !!c &&
    Array.isArray(c.target) &&
    !!confirmedConfig(c.target, c.ack, c.read) &&
    raw.split(/\r?\n/, 1)[0] === c.read
  );
}
export function receive(raw, confirmation = null, origin = "外部文件") {
  const item = {
    raw,
    confirmation,
    inject: confirmation ? "TIM3 实板采集" : origin,
  };
  try {
    item.b = parse(raw);
    if (confirmation && !matches(raw, confirmation))
      throw Error("采集头与配置回读不一致");
    item.source = confirmation ? "实测" : "示例";
  } catch (e) {
    item.source = "异常";
    item.reason = e.message;
  }
  return item;
}
export function qualifies(record, kind) {
  if (!record?.b || record.source !== kind || !["实测", "仿真"].includes(kind))
    return false;
  if (
    kind === "实测" &&
    (!record.board?.trim() ||
      !record.equipment?.trim() ||
      !matches(record.raw, record.confirmation) ||
      record.inject !== "TIM3 实板采集")
  )
    return false;
  return analyze(record.b).quality === "完整";
}
export function planRetest(record, cursor) {
  if (!["仿真", "实测"].includes(record.source))
    throw Error("请选择仿真或串口记录复测");
  const b = record.b;
  if (b.dt <= 2) throw Error("已是最短死区 2 μs，不能继续缩短");
  const index = b.rows[cursor]?.idx[0];
  if (index == null) throw Error("请定位有效表项");
  return {
    fc: String(b.f),
    m: b.m,
    dead: Math.max(2, b.dt - 1),
    researchTab: 0,
    parent: record.id,
    retestIndex: index,
    inject: "正常",
  };
}
const normalize = (raw) => raw.trim().replaceAll("\r\n", "\n");
export function append(state, input) {
  const { source, b, raw = "" } = input;
  if (!state.predict?.trim()) throw Error("请先写预测");
  if (
    ["实测", "示例", "异常"].includes(source) &&
    state.records.some(
      (r) =>
        ["实测", "示例", "异常"].includes(r.source) &&
        normalize(r.raw) === normalize(raw),
    )
  )
    throw Error("重复批次，未再导入");
  const record = {
    id: "R" + String(state.records.length + 1).padStart(3, "0"),
    at: new Date().toLocaleString(),
    question: state.question,
    predict: state.predict,
    raw,
    inject: state.inject,
    version: "Lab 1 · 72 MHz",
    board: state.boardRev,
    wiring: state.wires.slice(),
    ...input,
  };
  if (source === "实测" || source === "异常")
    record.equipment = state.equipment;
  if (state.parent && ["实测", "仿真"].includes(source)) {
    const old = state.records.find((r) => r.id === state.parent);
    const index = state.retestIndex;
    const pos = b.rows.findIndex((row) => row.idx[0] === index);
    if (
      !old?.b ||
      old.source !== source ||
      b.f !== old.b.f ||
      b.m !== old.b.m ||
      !(b.dt < old.b.dt) ||
      !old.b.rows.some((row) => row.idx[0] === index) ||
      pos < 0
    ) {
      const reason = "复测需保持原来源、载波、调制比和表项，并缩短死区";
      if (source !== "实测") throw Error(reason);
      record.source = "异常";
      record.reason = reason;
    } else {
      record.parent = state.parent;
      record.retestIndex = index;
      (state.marks ??= {})[record.id] = {
        cursor: pos,
        pan: 0,
        cursorB: 10,
        zoomT: "100",
      };
      state.parent = "";
      delete state.retestIndex;
    }
  }
  state.records.push(record);
  state.current = record.id;
  state.predict = "";
  return record;
}
