// Legacy page numbers are persisted in existing Windows archives.
export const pages = [
  {
    page: 0,
    key: "wave",
    title: "波形实验室",
    icon: "activity",
    field: "tab",
    tabs: ["intro", "timer", "challenge", "debug"],
  },
  {
    page: 1,
    key: "program",
    title: "编程工坊",
    icon: "square-code",
    field: "codeTab",
    tabs: ["editor", "compare", "buffer"],
  },
  {
    page: 2,
    key: "board",
    title: "接线实验台",
    icon: "cable",
    field: "boardTab",
    tabs: ["wiring", "pins", "kit", "electric"],
  },
  {
    page: 3,
    key: "sim",
    title: "三相仿真",
    icon: "chart-spline",
    field: "model",
    tabs: ["circle", "lookup", "dft"],
  },
  {
    page: 4,
    key: "research",
    title: "研究档案",
    icon: "flask-conical",
    field: "researchTab",
    tabs: ["records", "matrix", "replay", "device"],
  },
  {
    page: 5,
    key: "course",
    title: "工程课程",
    icon: "cpu",
    field: "mode",
    tabs: ["teach", "practice", "exam", "reference"],
  },
  { page: 6, key: "study", title: "学习地图", icon: "map" },
  { page: 7, key: "thesis", title: "论文工作台", icon: "book-open-text" },
  { page: 8, key: "defense", title: "答辩训练", icon: "messages-square" },
  { page: 9, key: "settings", title: "档案与设置", icon: "settings-2" },
];
export const pageById = Object.fromEntries(pages.map((p) => [p.page, p]));
const destinations = new Map();
for (const p of pages) {
  destinations.set(p.key, {
    page: p.page,
    ...(p.field ? { [p.field]: 0 } : {}),
  });
  p.tabs?.forEach((tab, i) =>
    destinations.set(tab, { page: p.page, [p.field]: i }),
  );
}
export function locate(target) {
  if (!destinations.has(target)) throw Error("未知学习目标 " + target);
  return { ...destinations.get(target) };
}
export const routes = {
  系统学习: [
    "wave",
    "board",
    "program",
    "sim",
    "course",
    "research",
    "thesis",
    "defense",
  ],
  开题: ["sim", "thesis", "defense", "board", "wave"],
  实物: ["board", "course", "program", "research"],
  实验论文: ["research", "sim", "thesis", "course"],
  答辩冲刺: ["defense", "research", "sim", "course"],
  自由探索: [
    "course",
    "wave",
    "program",
    "board",
    "sim",
    "research",
    "thesis",
    "defense",
  ],
};
export function validLocation(v) {
  const validIndex = (x, count) => Number.isInteger(x) && x >= 0 && x < count;
  return (
    Object.hasOwn(routes, v.route) &&
    Number.isInteger(v.page) &&
    !!pageById[v.page] &&
    validIndex(v.level, 3) &&
    pages.every(
      ({ field, tabs }) =>
        !field || v[field] === undefined || validIndex(v[field], tabs.length),
    )
  );
}
export function learningPlan(s, now = new Date()) {
  const days = Math.ceil((new Date(s.deadline + "T23:59:59") - now) / 86400000);
  let targets = routes[s.route].slice(),
    reasons = [];
  function promote(name, why) {
    targets = [name, ...targets.filter((t) => t !== name)];
    reasons.unshift(why);
  }
  if (s.route === "实物") {
    if (s.hardware) promote("course", "已购板，先核对工程与上电条件。");
    else promote("board", "无板可先练习虚拟接线。");
  }
  if (days >= 0 && days <= 3) {
    if (["开题", "实验论文"].includes(s.route))
      promote("thesis", "临近截止日，先查章节和引用。");
    if (s.route === "系统学习")
      promote("course", "临近截止日，先核对工程缺口。");
  }
  const last = s.attempts.at(-1),
    due = last && now - last.at > 864e5 * (last.ok ? 3 : 1);
  if (due || (last && !last.ok))
    promote(
      "wave",
      due ? "已到复习日，优先重练。" : "上次计算有误，优先补周期。",
    );
  if (s.defer) {
    targets.push(targets.shift());
    reasons.unshift("首项已延期。");
  }
  return {
    days,
    targets,
    reason: reasons.join("") || "按当前路线，每项最多 30 分钟。",
  };
}
export const checks = [
  { label: "目标", target: "teach" },
  { label: "前置", target: "electric" },
  { label: "类比", target: "intro" },
  { label: "概念", target: "intro" },
  { label: "意义", target: "teach" },
  { label: "术语", target: "intro" },
  { label: "原理", target: "circle" },
  { label: "动态演示", target: "timer" },
  { label: "推导", target: "lookup" },
  { label: "参数实验", target: "circle" },
  { label: "硬件", target: "pins" },
  { label: "代码", target: "editor" },
  { label: "单步", target: "editor" },
  { label: "毕设关联", target: "teach" },
  { label: "常见错误", target: "debug" },
  { label: "排查", target: "wiring" },
  { label: "测验", target: "challenge" },
  { label: "挑战", target: "challenge" },
  { label: "答辩", target: "defense" },
  { label: "来源", target: "reference" },
];
export const milestones = [
  { label: "闭合虚拟开关", target: "intro", observed: (s) => s.on },
  { label: "预测电平", target: "intro", observed: (s) => s.guess },
  { label: "观察波形", target: "intro", observed: (s) => s.adjusted },
  { label: "展开术语", target: "intro", observed: (s) => s.termsSeen },
  {
    label: "计算时间",
    target: "challenge",
    observed: (s) => s.attempts.some((t) => t.ok),
  },
  { label: "调整占空比", target: "intro", observed: (s) => s.adjusted },
  { label: "上下计数", target: "timer", observed: (s) => s.step > 0 },
  { label: "读取预装载", target: "timer", observed: (s) => s.step >= 4 },
  { label: "指针与位域", target: "buffer", observed: (s) => s.badFrame },
  {
    label: "编译函数",
    target: "compare",
    observed: (s) =>
      s.practiceResult?.cases.every((c) => c[3] === "返回值 " + c[2]),
  },
  { label: "识别引脚", target: "pins", observed: (s) => s.pinSeen },
  {
    label: "共地检查",
    target: "wiring",
    observed: (s) => s.wiring?.startsWith("虚拟检查通过"),
  },
  {
    label: "独立挑战",
    target: "challenge",
    observed: (s) => s.attempts.some((t) => t.ok && !t.help),
  },
  { label: "故障假设", target: "debug", observed: (s) => s.hyp },
  { label: "修复复测", target: "debug", observed: (s) => s.drill === 2 },
  { label: "反向讲解", target: "debug", observed: (s) => s.oral },
  { label: "真板接入", target: "device", observed: (s) => null },
  { label: "导出备份", target: "settings", observed: (s) => s.backupAt },
];
