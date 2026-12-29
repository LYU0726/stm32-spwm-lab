// Six optional tabletop puzzles. No writes to the lab's research records or graded tests.
const bit = [0, 1],
  angles = [0, 120, 240],
  speeds = [8, 10, 12],
  waits = [2, 3, 4, 5];
const sum = (v) => v.reduce((s, n, i) => s + n * (8 >> i), 0);
const rows = [
  [10, 0.9, 2],
  [8, 0.8, 2],
  [10, 0.9, 5],
  [12, 0.8, 2],
];
const compare = (v) =>
  rows[0].flatMap((_, i) =>
    rows
      .filter((_, j) => v[j])
      .map((r) => r[i])
      .every((x, _, a) => x === a[0])
      ? []
      : [i],
  );
const chosen = (v) => v.filter(Boolean).length;
const width = ([f]) => 50 / f;
const margin = (v) => Math.max(0, width(v) - v[1]);
const round = (v) => +v.toFixed(3);
const bits = (n) => Array(n).fill(bit);
const speedLabel = (f) => "每秒 " + f * 1000 + " 轮";
const waitLabel = (t) => "等 " + t + " 微秒";
export const missions = [
  {
    lesson: "ground",
    title: "校准电压表",
    ranges: bits(2),
    initial: (b) => (b ? [1, 0] : [0, 1]),
    goal: (b) =>
      `灯塔的电表接反了。点按钮移动两支表笔，把读数调到 ${b ? "−" : ""}3.3 伏。`,
    pass: ([r, k], b) => r - k === (b ? -1 : 1),
    hint: ([r, k], b) =>
      r === k
        ? "两支笔碰着同一个点。想要有差值，就把其中一支移到另一端。"
        : b
          ? "红笔要比黑笔低。哪一端是 0 伏？"
          : "正数表示红笔更高。看看两支笔分别接在哪一端。",
    why: (b) =>
      b
        ? "红笔在负极，黑笔在正极，0 减 3.3 得到 −3.3 伏。"
        : "红笔在正极，黑笔在负极。3.3 减 0，电表就显示 3.3 伏。",
  },
  {
    lesson: "duty",
    title: "编一段灯语",
    ranges: bits(8),
    goal: (b) =>
      `点格子安排亮灭。每 4 格为一轮，先亮 ${b ? 3 : 2} 格，再灭 ${b ? 1 : 2} 格。让灯完整重复两轮。`,
    pass: (v, b) => v.every((n, i) => n === Number(i % 4 < (b ? 3 : 2))),
    hint: (v, b) => {
      const i = v.findIndex((n, i) => n !== Number(i % 4 < (b ? 3 : 2)));
      return i < 0
        ? "再从头数一次，两轮应该一模一样。"
        : `从左数，第 ${i + 1} 格应该${v[i] ? "熄灭" : "点亮"}。把后四格和前四格一一对照。`;
    },
    why: (b) =>
      b
        ? "每轮 4 格中有 3 格亮，占空比是 75%。改变的是亮的比例。"
        : "第 5 格从头重复。每轮 4 格中亮 2 格，占空比是 50%。",
  },
  {
    lesson: "bits",
    title: "写入识别码",
    ranges: bits(4),
    goal: (b) =>
      `芯片只认识开和关。点亮几个开关，让亮着的数字相加刚好是 ${b ? 10 : 13}。`,
    pass: (v, b) => sum(v) === (b ? 10 : 13),
    hint: (v, b) => {
      const n = (b ? 10 : 13) - sum(v);
      return n === 0
        ? "把亮着的数从大到小加起来，核对目标。"
        : `现在${n > 0 ? "还差" : "多了"} ${Math.abs(n)}。先试能放下的最大一份，剩下的用小数字凑。`;
    },
    why: (b) =>
      b
        ? "8 + 2 = 10，四个开关写作 1010。"
        : "8 + 4 + 1 = 13，四个开关写作 1101。",
  },
  {
    lesson: "phase",
    title: "错开三路信号",
    ranges: [angles, angles],
    goal: (b) =>
      `A 固定在 0°。让 ${b ? "C" : "B"} 先到 120°，${b ? "B" : "C"} 到 240°，把一圈分成三份。每点一次前进 120°。`,
    pass: ([B, C], b) => B === (b ? 240 : 120) && C === (b ? 120 : 240),
    hint: ([B, C], b) =>
      B === C
        ? "B 和 C 还在同一格。圆周上相同的角度会重叠。"
        : `一圈是 360°。先让 ${b ? "C" : "B"} 离开起点一格，再把另一路移到剩下的空位。`,
    why: () => "三个位置都隔了 120°。三路同速向前，间距就会保持不变。",
  },
  {
    lesson: "dead",
    title: "救回短脉冲",
    ranges: [speeds, waits],
    initial: () => [12, 5],
    goal: (b) =>
      b
        ? "一轮只分到 5% 的高电平。让等待保持 4 微秒，把理想余量调成 1 微秒。"
        : "一轮只分到 5% 的高电平。让等待保持 5 微秒，把理想余量调成 1.25 微秒。",
    pass: (v, b) => v[1] === (b ? 4 : 5) && margin(v) === (b ? 1 : 1.25),
    hint: (v, b) =>
      v[1] !== (b ? 4 : 5)
        ? "先把等待恢复到题目规定的时间。"
        : `把目标余量和等待相加。指令需要 ${b ? 5 : 6.25} 微秒。每秒轮数越少，指令越长。`,
    why: (b) =>
      (b ? "100 × 5% − 4 = 1" : "125 × 5% − 5 = 1.25") +
      " 微秒。这是理想计算，真实信号还需要测量。",
  },
  {
    lesson: "study",
    title: "找出有效对照",
    ranges: bits(4),
    goal: (b) =>
      `点选两次实验，只研究${b ? "每秒轮数" : "等待时间"}的影响。其他条件必须完全相同。`,
    pass: (v, b) => chosen(v) === 2 && compare(v).join() === (b ? "0" : "2"),
    hint: (v, b) =>
      chosen(v) !== 2
        ? "需要恰好选两行。再点一次选中的行可取消。"
        : "两行之间变了" +
          compare(v)
            .map((i) => ["每秒轮数", "调制比", "等待时间"][i])
            .join("和") +
          "。再核对目标那一列。",
    why: (b) =>
      b
        ? "B 和 D 只有每秒轮数不同。调制比都是 0.8，等待都是 2 微秒。"
        : "A 和 C 只有等待从 2 微秒变到 5 微秒。其他条件相同，才能比较等待的影响。",
  },
];
export const freshMission = (k, variant = 0) => ({
  variant,
  values: missions[k].initial?.(variant) ?? missions[k].ranges.map((s) => s[0]),
  helped: false,
  solved: false,
});
const dict = (x) => !!x && typeof x === "object" && !Array.isArray(x);
function validTrial(k, t) {
  const m = missions[k];
  return (
    dict(t) &&
    bit.includes(t.variant) &&
    typeof t.helped === "boolean" &&
    typeof t.solved === "boolean" &&
    Array.isArray(t.values) &&
    t.values.length === m.ranges.length &&
    m.ranges.every((range, i) => range.includes(t.values[i])) &&
    (!t.solved || m.pass(t.values, t.variant))
  );
}
export function validBeacon(g) {
  const pointers = [g.repair, g.beaconAt];
  if (g.beacon === undefined) return pointers.every((x) => x === undefined);
  return (
    dict(g.beacon) &&
    pointers.every(
      (k) =>
        k === undefined || (Number.isInteger(k) && Object.hasOwn(g.beacon, k)),
    ) &&
    Object.entries(g.beacon).every(
      ([k, t]) =>
        /^[0-5]$/.test(k) &&
        validTrial(k, t) &&
        (t.previous === undefined
          ? t.variant === 0
          : validTrial(k, t.previous) &&
            t.previous.solved &&
            t.previous.variant !== t.variant &&
            t.previous.previous === undefined),
    )
  );
}
const done = (t) => !!(t?.solved || t?.previous);
export const repaired = (g) =>
  Object.values(g.beacon ?? {}).filter(done).length;
export const nextRepair = (g) =>
  missions.findIndex((_, k) => !done(g.beacon?.[k]));
export function move(k, t, op, slot) {
  const m = missions[k];
  if (op === "again" && t.solved) {
    const { previous, ...last } = t;
    return { ...freshMission(k, 1 - t.variant), previous: last };
  }
  if (t.solved) return t;
  if (op === "turn" && m.ranges[slot]) {
    const range = m.ranges[slot];
    t.values[slot] = range[(range.indexOf(t.values[slot]) + 1) % range.length];
  }
  if (op === "set" && k === 4) {
    const i = speeds.includes(slot) ? 0 : 1;
    if (m.ranges[i].includes(slot)) t.values[i] = slot;
  }
  if (op === "check") t.solved = m.pass(t.values, t.variant);
  if (op === "hint" || op === "lesson" || (op === "check" && !t.solved))
    t.helped = true;
  return t;
}

function consoleFor(k, t, control) {
  const v = t.values;
  const turn = (i, text, aria, lit) => control("turn", i, text, aria, lit);
  switch (k) {
    case 0:
      return `<div class="bc-meter"><img src="assets/images/m${v.join("")}.jpg" alt="电源上端为正，下端为负"><b>${(v[0] - v[1]) * 3.3} V</b></div>
   <div class="bc-line">${["红", "黑"].map((c, i) => turn(i, `${c}笔在${v[i] ? "正" : "负"}极 · 移动`, "移动" + c + "笔")).join("")}</div>`;
    case 1:
      return `<div class="bc-line bc-beats">${v.map((n, i) => turn(i, i + 1 + "<small>" + (n ? "亮" : "灭") + "</small>", "切换第 " + (i + 1) + " 格", !!n)).join("")}</div><output>亮了 ${chosen(v)} 格，共 8 格</output>`;
    case 2:
      return `<div class="bc-line">${v.map((n, i) => turn(i, (8 >> i) + "<small>" + (n ? "开" : "关") + "</small>", (n ? "断开 " : "接通 ") + (8 >> i), !!n)).join("")}</div><output>${v.join("")}　合计 ${sum(v)}</output>`;
    case 3:
      return `<div class="bc-line bc-tracks">${angles.map((n) => `<div>${n}°<strong>${[0, ...v].flatMap((val, i) => (n === val ? ["ABC"[i]] : [])).join(" ") || "空"}</strong></div>`).join("")}</div><div class="bc-line">${v.map((_, i) => turn(i, "BC"[i] + " 前进 120°", "BC"[i] + " 前进 120 度")).join("")}</div>`;
    case 4:
      return `<div class="bc-line">${speeds.map((f) => control("set", f, f * 1000 + " 轮", speedLabel(f), f === v[0])).join("")}</div>
  <div class="bc-line">${waits.map((w) => control("set", w, w + " 微秒", waitLabel(w), w === v[1])).join("")}</div>
  <output>指令 ${round(width(v))} 微秒 · 余量 ${round(margin(v))} 微秒</output>`;
    case 5:
      return `<div class="bc-table"><div><span>组别</span><span>轮数 / 秒</span><span>调制比</span><span>等待</span></div>${rows.map(([f, m, w], i) => turn(i, `<b>${"ABCD"[i]}</b><span>${f * 1000}</span><span>${m}</span><span>${w} 微秒</span>`, "实验 " + "ABCD"[i], !!v[i])).join("")}</div>`;
  }
}
export function game(g, k, action, op) {
  const t = g.beacon[k],
    m = missions[k],
    n = repaired(g);
  const control = (name, num, body, label, lit) =>
    action(
      "beacon:" + name + ":" + num,
      body,
      lit ? "lit" : "",
      `aria-label="${label}" ${lit === undefined ? "" : "aria-pressed=" + lit} ${t.solved ? "disabled" : ""}`,
    );
  const finished = n === missions.length;
  return `<div class="bc-page">
 <div class="bc-hero ${finished ? "lit" : ""}"><small>模拟挑战</small><h2>${finished ? "灯塔亮了" : "修复灯塔"}</h2><span>已修复 ${n} / ${missions.length}</span></div>
 <div class="bc-route" aria-label="选择挑战">${missions.map((x, i) => action("beacon:go:" + i, `<img src="assets/images/unit${i + 1}.png" alt="">${done(g.beacon[i]) ? "<b>✓</b>" : ""}`, i === k ? "sel" : "", `title="${x.title}" aria-label="挑战 ${i + 1} · ${x.title}" aria-pressed="${k === i}"`)).join("")}</div>
 <h3 tabindex="-1">${k + 1}. ${m.title}${t.variant ? " · 第二组" : ""}</h3>
 <p>${m.goal(t.variant)}</p>
 <div class="bc-panel">${consoleFor(k, t, control)}</div>
 <div class="bc-feedback" tabindex="-1" role="status">${t.solved ? `<b>${t.helped ? "跟着提示修好了" : "修好了"}！</b>${m.why(t.variant)}` : op === "hint" || op === "check" || op === "resume" ? `<b>${op === "check" ? "再试一次。" : "线索　"}</b>${m.hint(t.values, t.variant)}` : ""}</div>
 <div class="bc-foot">${
   t.solved
     ? action("beacon:again", "换个条件", "plain") +
       action(
         finished ? "book" : "beacon:next",
         finished ? "回到手册" : "下一处",
         "primary",
       )
     : action("beacon:lesson", "回课里找答案", "plain") +
       action("beacon:hint", "来条线索", "plain") +
       action("beacon:check", "检查结果", "primary")
 }</div>
 </div>`;
}
