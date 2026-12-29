import { encode, decode } from "./math.mjs";
export const smallTasks = [
  "把引脚从高切到低。用灯两端相差多少伏，解释为什么会亮。",
  "从一格格的亮灭图里找一整轮。从开始亮到下一次开始亮，中间要切换几次？",
  "先估算一圈能传几个字节。用自己的话讲清发送端为什么要对着接收端。",
  "让计时器每两拍记一次。算清一次记录用了多久，再看定时中断这只闹钟。",
  "只朝一个方向数，走到第 8 步。分清最高读数和一轮总步数。",
  "先算 63% 再乘，和先乘后除各试一次。比一比，哪一步让小数消失了。",
  "对着往返路线数 8 步。说说上限相同时，去程和回程各要多久。",
  "把点分别放到圆的上、下、左、右四处。把高度记成一张小表。",
  "从 10 千次换成 8 千次。先猜每次向前走几格，再从图上核对。",
  "转动 120 度，看看三路编号怎么变。只要交换其中两路，谁先到就变了。",
  "观察一对指令如何换班。算算三组这样的指令一共需要几根信号线。",
  "先比较 2 微秒和 5 微秒的余量，再展开编码演示。用拍数解释等待时间。",
  "让第一排漏掉一条记录，再打开第二排。说说为什么两种观察会不一样。",
  "先练 8 到 2，再改用 65536 个数。把跨零的两段时间加起来。",
  "算一下 20 毫秒能存多少、能发多少。标明哪个是板上的大小，哪个是串口的上限。",
  "找出缺行、参数不一致和覆盖这三种异常。每次都说出判断依据。",
  "保持两项不变，改变另一项，写下你期待看见的结果。",
  "分别用仿真、残缺记录和假想复测讲一次结论。列出未来实板上必须补做的观察。",
];
export const loopProgram = `int run(void) {
  int a[3] = {1, 3, 2};
  int sum = 0;
  for (int i = 0; i < 3; i++) {
    sum = sum + a[i];
  }
  return sum;
}`;
export const extraTitles = {
  code: "跟着程序走一遍",
  spwm: "比较两端的指令",
  phase: "用两相算线电压",
  dead: "看看死区怎样写进芯片",
};
const round = (x) => +x.toFixed(3);
export const modes = {
  code: [0, 1, 2, 3, 4],
  spwm: [0, 1, 2, 3],
  phase: [0, 60, 150, 240],
  dead: [2, 3, 4, 5],
};
export function extension(id, i, action, esc) {
  const select = (labels) =>
    '<div class="g-segment">' +
    labels
      .map((label, j) =>
        action(
          "more:" + modes[id][j],
          label,
          i === modes[id][j] ? "sel" : "",
          "aria-pressed=" + (i === modes[id][j]),
        ),
      )
      .join("") +
    "</div>";
  const panel = (intro, body) =>
    '<div class="g-depth g-extra"><p>' + intro + "</p>" + body + "</div>";
  if (id === "code") {
    const values = [1, 3, 2],
      sum = values.slice(0, i).reduce((a, b) => a + b, 0);
    return panel(
      "把三个数放进一排格子，叫数组 a。格子从 0 开始编号，a[i] 就是去编号为 i 的格子里取数。sum 是记合计数的地方。",
      "<pre>" +
        esc(loopProgram) +
        "</pre><p>先看 for 括号里的三件事。从 i = 0 开始。只要 i 小于 3，就把这一格加进去。每做完一次，i++ 让编号加 1。</p>" +
        '<div class="g-memory">' +
        values
          .map(
            (x, j) =>
              '<span class="' +
              (j + 1 === i ? "lit" : "") +
              '">a[' +
              j +
              "]<br><b>" +
              x +
              "</b></span>",
          )
          .join("") +
        "</div>" +
        '<p role="status">' +
        (i === 0
          ? "还没读，合计 0。"
          : i === 4
            ? "i 等于 3，条件不成立，跳出循环。合计 6，交回结果。"
            : "读到第 " +
              (i - 1) +
              " 个格子（编号从 0 开始）。" +
              (sum - values[i - 1]) +
              " + " +
              values[i - 1] +
              " = " +
              sum +
              "。") +
        "</p>" +
        action(
          "more:" + (i === 4 ? 0 : i + 1),
          i === 4 ? "从头再走" : "走下一步",
          "primary",
        ) +
        action("compileDemo", "用工坊检查结果", "link") +
        "<p>写 &amp;a[0] 能得到第一格的位置。用 int *p = &amp;a[0] 记住它，p 就是指针。读 *p 取得里面的 1。下一步可以在工坊把第三个数换成 4，预测合计会变成几。</p>",
    );
  }
  if (id === "spwm") {
    const [ref, carrier] = [
      [0.6, 0],
      [0.6, 0],
      [-0.6, 0],
      [0.6, -0.8],
    ][i];
    const a = Number(ref > carrier),
      b = Number(-ref > carrier);
    return panel(
      "在单相全桥的理想模型中，左、右两端各受一组开关控制。先把高记成 1，低记成 0。像读两支表笔一样，算左边减右边。",
      "<p>把正弦高度和它的相反数分别拿来跟同一条快速升降的线比较。高于这条线就记 1，否则记 0。这条线叫三角载波。这里只截取一个瞬间。</p>" +
        select(["看规则", "正半圈", "负半圈", "两边都高"]) +
        (i
          ? '<div class="g-memory"><span>左侧 ' +
            ref +
            "<br><b>" +
            a +
            "</b></span><span>载波<br><b>" +
            carrier +
            "</b></span><span>右侧 " +
            -ref +
            "<br><b>" +
            b +
            '</b></span></div><p role="status">左 ' +
            a +
            " − 右 " +
            b +
            "，两端相差 " +
            ["−1", "0", "+1"][a - b + 1] +
            "。</p>"
          : "<p>先选正半圈，再比较负半圈。最后试试把载波放到两侧参考值的下方。</p>") +
        "<p>正半圈在 0 和 +1 之间切换，负半圈在 0 和 −1 之间切换，这就是单极性调制。三相时用同一载波分别和错开 120° 的三个参考值比较。这里只演示逻辑，数值没有电压单位。</p>",
    );
  }
  if (id === "phase") {
    const ratio = (angle) => 0.5 + 0.4 * Math.sin((angle * Math.PI) / 180),
      a = ratio(i),
      b = ratio(i - 120);
    return panel(
      "把电源两端的电压当作 1。每轮中，高时给 1，低时给 0。这样每一相的平均值就等于高电平所占的比例。取调制比 0.8，A、B 相错开 120°。",
      select(modes.phase.map((n) => "看 " + n + "°")) +
        '<div class="g-memory"><span>A 相<br><b>' +
        round(a) +
        "</b></span><span>B 相<br><b>" +
        round(b) +
        "</b></span></div>" +
        '<p role="status">A 减 B，相差 ' +
        round(a - b) +
        "。用未舍入的数计算，最后保留三位小数。</p>" +
        "<p>两相对同一个参考点量得的平均电压相减，就得到两根线之间的平均电压。两边都有的 0.5 正好抵消。</p>" +
        "<p>在 60°，A 的高度约为 0.866，B 约为 −0.866，相差约 1.732。把一条边长为 2 的等边三角形平分，直角边长 1，斜边长 2，高就是 √(2² − 1²) = √3，约 1.732。</p>" +
        "<p>用正弦相减公式，sin θ − sin(θ − 120°) = 2 sin 60° × cos(θ − 60°)。余弦表示圆上的左右位置，最大为 1。所以理想线基波峰值是 √3 × m ÷ 2，再乘电源电压。这个模型忽略了死区和实际电路损耗。</p>",
    );
  }
  const raw = encode(i),
    full = decode(raw),
    base = raw < 192 ? 128 : 192,
    group = raw < 192 ? 2 : 8,
    offset = raw < 192 ? 64 : 32;
  return panel(
    "把定时器的一个节拍当成一小格。在本例中每微秒有 72 格。芯片给等待时间留了 8 个二进制位，最多直接记到 255。为了表示更长的等待，它把不同范围分组计数。",
    select(modes.dead.map((d) => "算 " + d + " 微秒")) +
      "<ol><li>" +
      i +
      " × 72 = " +
      full +
      " 拍。</li><li>这一档每 " +
      group +
      " 拍为一组。" +
      full +
      " ÷ " +
      group +
      " = " +
      full / group +
      " 组。</li><li>这一档从 " +
      offset +
      " 组开始，超过了 " +
      (full / group - offset) +
      " 组。把它加到该档的起始编号 " +
      base +
      "。</li></ol>" +
      '<p role="status"><b>' +
      base +
      " + " +
      (raw - base) +
      " = " +
      raw +
      "，写成十六进制是 0x" +
      raw.toString(16).toUpperCase() +
      "。</b></p>" +
      "<p>怎么反过来查？先减去起始编号，再加回起始组数，最后乘每组拍数。(" +
      raw +
      " − " +
      base +
      " + " +
      offset +
      ") × " +
      group +
      " = " +
      full +
      " 拍。</p>" +
      "<details><summary>为什么这样分组？</summary><p>编号 0～127 逐拍记。128～191 每 2 拍一组，从 64 组起算。192～223 每 8 拍一组，从 32 组起算。224～255 每 16 拍一组，从 32 组起算。分组越大，能等得越久，能选的时间间隔也越粗。这里四个选项都可以准确表示。</p></details>" +
      "<p>这是本项目 TIM1 在死区时钟为 72 兆赫时的 DTG 编码。真实时钟和引脚间隔要另外核对。</p>",
  );
}
