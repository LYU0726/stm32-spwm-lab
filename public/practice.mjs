// Each path pairs a new situation with a change of conditions. All examples are simulated.
const number = (
  lesson,
  question,
  unit,
  answer,
  hint,
  explanation,
  mistakes = {},
) => ({ lesson, question, unit, answer, hint, explanation, mistakes });
const pick = (lesson, question, choices, answer, hint) => ({
  lesson,
  question,
  choices,
  answer,
  hint,
  explanation: choices[answer][1],
});
function bell(b) {
  return {
    title: b ? "玩具车为什么停了" : "按下门铃却没响",
    situation: b
      ? "一辆玩具车用 3 伏电池。电机和导线都完好，开关还断着。"
      : "屏幕上的门铃用一节 3.3 伏电源。按钮按着，电源和铃都完好，可是回去的线断了。",
    steps: [
      b
        ? pick(
            "loop",
            "先做哪一步？",
            [
              ["合上开关", "开关接通，电池、电机和导线才连成完整的一圈。"],
              ["再断开一根线", "这会多一个缺口。找一找原来的缺口。"],
              ["一直等", "只要开关断着，电流就没有完整的路。"],
            ],
            0,
            "从正极出发，沿着导线找到中断的地方。",
          )
        : pick(
            "loop",
            "要让门铃响起来，应该改变什么？",
            [
              [
                "换一节电池",
                "电源两端已有电压。再看看经过铃之后，电流能回到电源吗？",
              ],
              ["把按钮按得更久", "按钮已经接通。顺着另一根线再走一遍。"],
              [
                "接回断开的线",
                "接好以后，按钮、铃和导线接成一圈，电流才能持续通过铃。",
              ],
            ],
            2,
            "沿着导线走一圈，在哪里走不通？",
          ),
      b
        ? number(
            "ground",
            "两支表笔都搭在电池的正极。表上读几伏？",
            "伏",
            0,
            "两支笔现在站在同一级台阶上。",
            "3 − 3 = 0 伏。两笔的落点相同，即使电池有电，读数也是零。",
          )
        : number(
            "ground",
            "再测电源。红笔接 0 伏，黑笔接 3.3 伏。电压表读几伏？",
            "伏",
            -3.3,
            "电压表用红笔所在点减去黑笔所在点。红笔比黑笔低，别漏掉符号。",
            "0 − 3.3 = −3.3 伏。接线改变了读数的正负，电源本身没有反过来。",
            { 3.3: "先看红笔在哪里。红笔更低，做减法会得到什么符号？" },
          ),
    ],
    explain: "把“是否有一条完整的路”和“两支表笔相差多少”分别讲清楚。",
  };
}
function beacon(b) {
  const [hz, d, t, hi] = b ? [2500, 30, 400, 120] : [4000, 40, 250, 100];
  return {
    title: "一盏新的信号灯",
    situation:
      "信号灯每秒 " + hz + " 轮，每轮有 " + d + "% 的时间收到亮灯指令。",
    steps: [
      number(
        "frequency",
        "完整一轮有多长？",
        "微秒",
        t,
        "1 秒有 1 000 000 微秒。把它平均分给所有轮次，先别用百分数。",
        "1 000 000 ÷ " + hz + " = " + t + " 微秒。这是亮和灭加在一起的时间。",
        { [hi]: "这里先算整轮。每秒 " + hz + " 轮，用一秒的微秒数除以轮数。" },
      ),
      number(
        "units",
        "这一轮中，亮灯指令持续多久？",
        "微秒",
        hi,
        "百分号表示每 100 份取几份。用整轮时间乘 " + d + "，再除以 100。",
        t +
          " × " +
          d +
          " ÷ 100 = " +
          hi +
          " 微秒。剩下 " +
          (t - hi) +
          " 微秒给灭灯。",
        {
          [t]: "这是整轮，还要取其中的 " + d + "%。",
          [t - hi]: "你算的是灭灯的时间。题目问亮灯的那一段。",
        },
      ),
    ],
    explain: "如果把每秒的轮数加倍，保持比例，哪两个时间会一起减半？",
  };
}
function timer(b) {
  const [top, ratio, cc] = b ? [800, 75, 600] : [600, 25, 150];
  return {
    title: "给一台新计时器画横线",
    situation:
      "计时器从 0 上到 " +
      top +
      "，再回到 0。每走一步用的时间一样。计数低于横线的两段合起来要占一轮的 " +
      ratio +
      "%。",
    steps: [
      number(
        "count",
        "从 0 出发到第一次返回 0，一共要走几步？",
        "步",
        top * 2,
        "把上坡和下坡分别数一遍。起点还没走出第一步。",
        top + " + " + top + " = " + top * 2 + " 步。顶点只经过一次。",
        { [top]: "你数到了顶端。还差从顶端走回 0 的那一半。" },
      ),
      number(
        "compare",
        "横线应画在离 0 多高的位置？",
        "格",
        cc,
        "一轮先乘 " + ratio + "%，再平均分给上坡和下坡。",
        top * 2 +
          " × " +
          ratio +
          "% ÷ 2 = " +
          cc +
          " 格。两边各走 " +
          cc +
          " 步，才是所需的高电平时间。",
        { [cc * 2]: "这是两段加起来的步数。横线决定其中一边的高度。" },
      ),
    ],
    explain: "尝试写出先乘后除的整数算式，并指出哪个数字代表往返。",
  };
}
function phases(b) {
  const [total, a, bPos] = b ? [600, 320, 120] : [360, 60, 300];
  return {
    title: "换一张短表，仍要错开三相",
    situation:
      "练习用的圆形表只有 " +
      total +
      " 格，从 0 编到 " +
      (total - 1) +
      "。三相平分一圈，编号向前增加。A 在第 " +
      a +
      " 格，B 比 A 落后三分之一圈。",
    steps: [
      number(
        "phase",
        "相邻两相间隔多少格？",
        "格",
        total / 3,
        "先找一整圈有多少格，再平均分成三段。",
        total + " ÷ 3 = " + total / 3 + " 格。这张表的长度和工程里的表不同。",
      ),
      number(
        "table",
        "B 现在落在哪个编号？",
        "格",
        bPos,
        "从 A 的编号减一段。如果结果为负，就加一整圈的格数。",
        b
          ? "320 − 200 = 120。没跨过开头，无需再绕一圈。"
          : "60 − 120 = −60。沿圆继续往回数，−60 + 360 = 300。",
        { [a + total / 3]: "这是领先的那一路，B 要往回数。" },
      ),
    ],
    explain: "如果每次更新三路都前进相同格数，它们之间的间隔会怎样？",
  };
}
function gap(b) {
  const [T, delay, left] = b ? [125, 3, 2] : [100, 4, 0];
  return {
    title: "记录里少了一段高电平",
    situation:
      "一轮 " +
      T +
      " 微秒，其中 4% 给高电平，但打开之前要等 " +
      delay +
      " 微秒。记录里没看到这个脉冲，还发现了过捕获标志。",
    steps: [
      number(
        "dead",
        "在理想模型里，等完还剩几微秒给高电平？",
        "微秒",
        left,
        "先取一轮的百分之四，再减去开头等待的时间。只扣一次。",
        T +
          " × 0.04 − " +
          delay +
          " = " +
          left +
          " 微秒。" +
          (b ? "模型还有余量，可是记录有缺口。" : "理想模型恰好处于临界。"),
      ),
      pick(
        "capture",
        "接下来怎么分辨是少了脉冲还是漏了记录？",
        [
          [
            "根据这份记录直接宣布没有输出",
            "过捕获说明旧读数可能被新的覆盖。缺口不能证明电路发生了什么。",
          ],
          [
            "先查记录，再用同一位置复测",
            "先检查覆盖和独立仪器读数，再固定载波与调制比，在同一表项用更短死区复测。",
          ],
          [
            "把缺口补成模型预测的值",
            "模型能提出预测，无法还原仪器未记录的内容。",
          ],
        ],
        1,
        "查看原记录有没有被覆盖，再想想还可以用什么仪器核对。",
      ),
    ],
    explain: "说说计算预测、记录异常和复测证据各能告诉你什么。",
  };
}
function claim(b) {
  return {
    title: b ? "频谱上的另一根柱子" : "改变节奏后，能得出什么结论",
    situation: b
      ? "在仿真中，你想研究调制比。两次都取一整圈，连同采样间隔在内的其他设置保持一致。第二次 150 赫兹的峰值变大，50 赫兹的峰值没变。"
      : "想知道开关更快是否会让最短的高电平变短。你拿到两组计算机仿真，还没有开发板测量。",
    steps: [
      pick(
        "study",
        "比较时该怎样安排两组条件？",
        [
          [
            "只改载波频率",
            b
              ? "这改变了开关速度，没改变要研究的调制比。"
              : "保持调制比和死区一致，只改变每秒开关的轮数，再比较同一相位。",
          ],
          ["同时改调制比和死区", "两者都可能影响结果，难以单独判断原因。"],
          [
            "只改调制比",
            b
              ? "控制其他参数后，可以比较调制比改变时各频率的幅度。"
              : "调制比控制比例变化的幅度，这次想研究的是开关速度。",
          ],
        ],
        b ? 2 : 0,
        "说出你想研究的量。允许改变的旋钮只有它。",
      ),
      b
        ? pick(
            "spectrum",
            "关于 50 赫兹的基波，怎样说才准确？",
            [
              [
                "这两次仿真的基波峰值一样",
                "两根柱子分属不同频率。看 50 赫兹这一项，才能判断基波有没有变强。",
              ],
              ["基波一定变强了", "150 赫兹的变化发生在另一个频率上。"],
              [
                "板上所有信号都没变",
                "仿真只反映模型，且 150 赫兹那一项已经变了。",
              ],
            ],
            0,
            "对着同一个频率读数，并交代数据的来源。",
          )
        : pick(
            "report",
            "如果仿真确实显示脉冲变窄，哪句话适合写进报告？",
            [
              [
                "实板测量已证实",
                "目前手里只有仿真，实板测量需要原始记录和来源。",
              ],
              [
                "只能说明模型中的趋势",
                "限定在这两组仿真条件下报告变化。实物结果还需独立测量和核查。",
              ],
              [
                "任何情况下都会消失",
                "变短和消失是两件事，两组条件也不能代表全部情况。",
              ],
            ],
            1,
            "先说数据是怎么取得的，再说可以推广到哪里。",
          ),
    ],
    explain: "把条件、预测、依据和仍需验证的部分讲给一位没有见过这张图的同学。",
  };
}
export const units = [bell, beacon, timer, phases, gap, claim].map((make) => [
  make(false),
  make(true),
]);
export const fresh = () => ({
  variant: 0,
  step: 0,
  helped: false,
  hint: false,
  results: [],
});
export const complete = (r) => r?.step === 2;
export const verdict = (r) =>
  complete(r)
    ? r.helped
      ? "练习后完成"
      : "首次完成"
    : r?.step
      ? "完成 1 / 2 步"
      : "开始";
export const countPassed = (g) =>
  Object.values(g.drills ?? {}).filter((r) => r.results.length).length;
export function validDrills(g) {
  const dict = (x) => x && typeof x === "object" && !Array.isArray(x);
  if (g.drills === undefined) return g.revisit === undefined;
  if (!dict(g.drills)) return false;
  if (
    g.revisit !== undefined &&
    (!Number.isInteger(g.revisit) || !Object.hasOwn(g.drills, g.revisit))
  )
    return false;
  return Object.entries(g.drills).every(
    ([k, r]) =>
      /^[0-5]$/.test(k) &&
      dict(r) &&
      [0, 1].includes(r.variant) &&
      [0, 1, 2].includes(r.step) &&
      typeof r.helped === "boolean" &&
      typeof r.hint === "boolean" &&
      (!r.hint || r.helped) &&
      Array.isArray(r.results) &&
      r.results.length <= 2 &&
      r.results.every((x) => typeof x === "boolean") &&
      (!complete(r) || (!r.hint && r.results[r.variant] === !r.helped)) &&
      (!r.variant || r.results.length > 0) &&
      (complete(r) || r.results.length <= r.variant || r.helped),
  );
}
export function grade(step, raw) {
  const text = String(raw)
    .normalize("NFKC")
    .trim()
    .replace("−", "-")
    .replace(",", ".");
  if (
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) ||
    !Number.isFinite(Number(text))
  )
    return { invalid: true, message: "请填一个数，单位已经写在上面。" };
  const value = Number(text);
  if (value === step.answer) return { ok: true, message: step.explanation };
  return {
    ok: false,
    message: step.choices?.[value]?.[1] ?? step.mistakes?.[value] ?? step.hint,
  };
}
