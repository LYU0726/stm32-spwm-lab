const n = (v, p = 3) => +v.toFixed(p);
const t = (x, y, text, cls = "") =>
  `<text x="${x}" y="${y}" class="${cls}">${text}</text>`;
const path = (d, cls = "") => `<path d="${d}" class="${cls}"/>`;
const dot = (x, y, r = 4, cls = "") =>
  `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
const box = (x, y, w, h, cls = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" class="${cls}"/>`;
const svg = (label, d, h = 245) =>
  `<svg viewBox="0 0 460 ${h}" role="img" aria-label="${label}">${d}</svg>`;
const line = (name, value, why) =>
  `<div class="g-reading" aria-live="polite" aria-atomic="true"><div>${name}</div><strong>${value}</strong><p>${why}</p></div>`;
const sketch = (name, diagram, reading) =>
  `<div class="g-mode"><i></i>${name}<span>模拟</span></div>${diagram}${reading}`;
function circuit({ on, wire = 1, r }, model) {
  const lit = on && wire;
  const msg = lit
    ? "灯亮了"
    : !wire
      ? on
        ? "开关还合着，灯却灭了"
        : "有两处断开"
      : "灯还没亮";
  const current = on ? n(3300 / r) : 0;
  const art = svg(
    r ? "电池、开关和电阻串联" : msg,
    `<g class="${lit ? "flow" : "wire"}">${path("M82 115V57H201M255 57H374V97M374 166V213H258M200 213H82V143")}
 ${path("M201 57L255 " + (on ? 57 : 26), "lever")}${dot(201, 57)}${dot(255, 57)}
 ${wire ? path("M200 213h58") : ""}${dot(200, 213)}${dot(258, 213)}
 ${path("M57 115H107M69 143H95", "battery")}
 ${r ? path("M374 97v6l-12 5 24 10-24 10 24 10-24 10 12 6v12") : `${lit ? dot(374, 131, 53, "aura") : ""}${dot(374, 131, 34, lit ? "bright" : "bulb")}${path("M350 107l48 48m0-48l-48 48", "filament")}`}
 ${lit ? path("M139 49l12 8-12 8M306 205l-12 8 12 8", "arrow") : ""}</g>
 ${t(56, 102, "+")}${t(56, 168, "−")}${t(125, 183, r ? "3.3 V" : "电池")}
 ${t(228, 90, on ? "开关闭合" : "开关断开", "warm")}
 ${t(272, 140, r ? r + " Ω" : "小灯")}
 ${t(229, 248, wire ? "回程线" : "这里断了", wire ? "" : "warm")}`,
    265,
  );
  return sketch(
    r ? "把灯换成电阻" : "电池与小灯",
    model
      ? model(r ? "电阻 " + r + " 欧，" + (on ? "开关闭合" : "开关断开") : msg)
      : art,
    r
      ? line(
          "电源 3.3 V",
          "电流 " + current + " mA",
          on
            ? `3.3 伏 ÷ ${r} 欧 × 1000 ≈ ${current} 毫安。`
            : "电阻两端变成 0 伏，电源两端仍有 3.3 伏。",
        )
      : line(
          lit ? "路通了" : "路没通",
          msg,
          lit
            ? "从电池的 + 出发，经过开关和灯，沿下方的线回到 −。"
            : wire
              ? "看上方的开关，右端还差一点才碰到。"
              : on
                ? "电流在下面找不到回去的路。"
                : "上面的开关和下面的线都要接上。",
        ),
  );
}
const examples = { loop: circuit, ohm: circuit };
export function display(id, settings, model) {
  return examples[id](settings, model);
}
import { dft } from "./math.mjs";
Object.assign(examples, {
  capture({ caseId: c, reveal }) {
    const sample = (y, ok) =>
      path(`M50 ${y}h112${ok ? "v-42h80v42" : "h80"}H410`, "signal");
    return sketch(
      "同一个时刻，两种观察",
      svg(
        "上排是记录，下排是独立观察",
        t(230, 30, "看到的记录") +
          sample(95, c === 0) +
          path("M162 40V222 M242 40V222", "grid") +
          t(230, 154, "另一路观察") +
          (reveal
            ? sample(220, c !== 2)
            : t(230, 211, "先猜猜这里是什么", "dim")),
      ),
      line(
        c === 0 ? "记录完整" : "证据不足",
        reveal ? ["两边都有脉冲", "实际有脉冲", "没有形成脉冲"][c] : "请先判断",
        reveal
          ? [
              "两种方法在同一时刻都看到了高电平。",
              "这个示例中独立观察有脉冲，原记录却漏了。",
              "这里设定为指令太短。两行都是平线。实测时还要核对分辨率。",
            ][c]
          : "第一行只能说明这次记录看到了什么。先别急着下结论。",
      ),
    );
  },
  wrap({ large }) {
    const count = large ? 65536 : 10,
      start = large ? 65530 : 8,
      end = large ? 4 : 2,
      steps = count - start + end;
    return sketch(
      "跨过一次零",
      svg(
        "从 " + start + " 走到 " + end,
        t(52, 33, "起点", "dim") +
          t(230, 33, "归零", "dim") +
          t(408, 33, "终点", "dim") +
          path("M52 116H408", "signal") +
          repeat(
            3,
            (i) =>
              dot(52 + i * 178, 116, 7, "hotBar") +
              t(52 + i * 178, 82, [start, 0, end][i]),
          ) +
          t(140, 161, count - start + " 步") +
          t(320, 161, end + " 步") +
          t(230, 218, "一圈 " + count + " 个位置", "mint"),
      ),
      line(
        "跨零一次",
        "共 " + steps + " 拍",
        `${count} − ${start} + ${end} = ${steps}。`,
      ),
    );
  },
  serial({ f }) {
    const bytes = 20 * f * 18;
    return sketch(
      "同一段 20 毫秒",
      svg(
        "产生 " + bytes + " 字节，最多传完 230 字节",
        t(30, 38, "板上记下 " + bytes + " 字节", "align-start") +
          box(30, 57, 400, 29, "emptyBar") +
          box(30, 57, (bytes / 4320) * 400, 29, "activeBar") +
          t(30, 135, "串口最多传完 230 字节", "align-start") +
          box(30, 152, 400, 29, "emptyBar") +
          box(30, 152, (230 / 4320) * 400, 29, "hotBar") +
          t(230, 221, "按同一比例画出"),
      ),
      line(
        f * 20 + " 轮 × 18 字节",
        bytes + " 字节",
        "11520 × 0.02 = 230.4，只能传完 230 个完整字节。先存一圈，再传给电脑。",
      ),
    );
  },
  frame({ error: e }) {
    return sketch(
      "模拟一批 5 条记录",
      svg(
        "批次核对示例",
        t(
          230,
          42,
          "要求 10 千赫　回读 " + (e === 2 ? 8 : 10) + " 千赫",
          e === 2 ? "warm" : "",
        ) +
          repeat(
            5,
            (i) =>
              box(
                22 + i * 85,
                77,
                74,
                71,
                i === 2 && [1, 3].includes(e) ? "hotBar" : "emptyBar",
              ) +
              t(
                59 + i * 85,
                119,
                i === 2 && e === 1 ? "缺" : i,
                i === 2 && [1, 3].includes(e) ? "ink" : "",
              ),
          ) +
          t(
            230,
            198,
            e === 3 ? "第 2 号有覆盖标志" : "逐个检查序号与状态",
            e === 3 ? "warm" : "dim",
          ),
      ),
      line(
        "模拟检查",
        ["信息一致", "缺少第 2 号", "参数不同", "记录被覆盖"][e],
        [
          "这份教学示例符合演示规则。",
          "序号 1 后面直接跳到 3。",
          "要的是 10，设备回读的却是 8。",
          "行数虽然够，但这条记录的边沿不可靠。",
        ][e],
      ),
    );
  },
  spectrum({ extra, missing }) {
    const samples = Array.from(
      { length: 200 },
      (_, i) => height(1.8 * i) + extra * height(5.4 * i),
    );
    const one = missing ? 0 : n(dft(samples, 1, 200)),
      three = missing ? 0 : n(dft(samples, 3, 200));
    const trace = missing
      ? graph(samples.slice(0, 86), 40, 76, (380 * 85) / 200, 35) +
        graph(
          samples.slice(87),
          40 + (380 * 87) / 200,
          76,
          (380 * 112) / 200,
          35,
        ) +
        path("M204 22v109", "hotLine")
      : graph([...samples, 0], 40, 76, 380, 35);
    return sketch(
      "用一圈的点拆出两种节奏",
      svg(
        "混合波和两种频率的幅度",
        path("M40 76H420", "grid") +
          trace +
          (missing
            ? t(230, 190, "第 87 个采样点缺失", "warm")
            : t(77, 175, "50 Hz") +
              box(135, 158, one * 257, 19, "activeBar") +
              t(77, 215, "150 Hz") +
              box(135, 198, three * 257, 19, "hotBar")),
      ),
      missing
        ? line(
            "199 / 200 点",
            "暂不计算",
            "缺了一个读数，无法直接按完整一圈来比较。",
          )
        : line(
            "50 赫兹占 " + one,
            "150 赫兹占 " + three,
            "用 50 赫兹的峰值 1 作为参照。每条的长度表示它自己的峰值。",
          ),
    );
  },
  study({ change: c }) {
    return sketch(
      "比较两次实验",
      svg(
        "三项参数横向对照",
        t(215, 35, "第一组", "mint") +
          t(364, 35, "第二组", "warm") +
          repeat(
            3,
            (i) =>
              t(79, 90 + i * 57, ["载波", "调制比", "死区"][i], "dim") +
              t(215, 90 + i * 57, ["10 千赫", "0.9", "2 微秒"][i]) +
              t(
                364,
                90 + i * 57,
                [
                  c === 1 ? "12 千赫" : "10 千赫",
                  "0.9",
                  c === 2 ? "2 微秒" : "5 微秒",
                ][i],
                (c === 1 && i === 0) || (c !== 2 && i === 2) ? "warm" : "",
              ),
          ),
      ),
      line(
        ["一项变化", "两项变化", "条件相同"][c],
        ["可比较等待的影响", "无法单独归因", "适合做重复实验"][c],
        [
          "载波频率和调制比相同，死区从 2 微秒变到 5 微秒。",
          "频率也变了。可能两个因素都产生了影响。",
          "要取得新的独立数据，不能只复制同一份文件。",
        ][c],
      ),
    );
  },
  report({ proof: k }) {
    return sketch(
      "答辩情境练习",
      frame(
        "证据和结论",
        [
          "条件　10 千赫，调制比 0.9",
          "预测　最短指令为 5 微秒",
          [
            "观察　模型中时间恰好用完",
            "观察　原始记录有缺口",
            "假设　独立仪器和复测一致",
          ][k],
          [
            "下一步　上板测量",
            "下一步　重采完整记录",
            "下一步　核对误差和适用范围",
          ][k],
        ],
        2,
      ),
      line(
        "证据边界",
        ["只能报告模型", "保留疑问", "限定在测过的条件内"][k],
        [
          "用“预测”“仿真显示”清楚标明依据。",
          "缺失的位置与原因仍然需要核实。",
          "这是演练。实际报告要引用原始记录和复测编号。",
        ][k],
      ),
    );
  },
});
const radians = (angle) => (angle * Math.PI) / 180;
const height = (angle) => Math.sin(radians(angle));
function sineCurve(x, y, w, h) {
  return graph(
    Array.from({ length: 73 }, (_, i) => height(i * 5)),
    x,
    y,
    w,
    h,
  );
}
Object.assign(examples, {
  sine({ angle }) {
    const s = height(angle),
      x = n(103 + 75 * Math.cos(radians(angle))),
      y = n(116 - 75 * s),
      p = 223 + (angle * 209) / 360;
    return sketch(
      "圆上的高度 → 波浪上的高度",
      svg(
        "转过 " + angle + " 度，高度 " + n(s),
        path("M16 116H444M103 29V203M223 29V203", "grid") +
          '<circle cx="103" cy="116" r="75" style="fill:none;stroke:#90b2bf;stroke-width:2.5"/>' +
          path(`M103 116L${x} ${y}H${p}`, "hotLine") +
          path(`M${p} 116V${y}`, "whiteLine") +
          sineCurve(223, 116, 209, 75) +
          dot(p, y, 6, "hotBar") +
          dot(x, y, 6, "hotBar") +
          t(103, 231, angle + "°", "warm") +
          t(224, 231, "0°") +
          t(429, 231, "360°"),
      ),
      line(
        "转了 " + angle + "°",
        "高度 " + n(s),
        Math.abs(s) < 1e-8
          ? "就在圆心的水平线上。"
          : s > 0
            ? "点在中线以上，高度为正。"
            : "点在中线以下，高度为负。",
      ),
    );
  },
  spwm({ angle, mod }) {
    const s = height(angle),
      d = (1 + mod * s) / 2;
    return sketch(
      "上图看高度，下图看脉宽",
      svg(
        "高电平占 " + n(d * 100) + "%",
        path("M50 75H410M50 24V126", "grid") +
          sineCurve(50, 75, 360, 48) +
          dot(50 + angle, 75 - 48 * s, 7, "hotBar") +
          pulse(50, 161, 360, 54, d) +
          t(22, 81, "0") +
          t(22, 166, "高") +
          t(22, 221, "低") +
          t(230, 146, "同一轮放大看", "dim"),
      ),
      line(
        "高度 " + n(s),
        "占空比 " + n(100 * d) + "%",
        `50% ${s < 0 ? "−" : "+"} ${n(Math.abs(50 * mod * s))}% = ${n(100 * d)}%。比例相对中点移动的幅度为 50 × ${mod} × ${n(s)} 个百分点。`,
      ),
    );
  },
  table({ f, turn }) {
    const step = 120 / f,
      count = 20 * f,
      i = (count * turn) / 100,
      pos = (i * step) % 2400;
    return sketch(
      "表里有 2400 个位置",
      svg(
        "当前第 " + i + " 次移动，表项 " + pos,
        path("M50 94H410", "grid") +
          sineCurve(50, 94, 360, 62) +
          dot(50 + turn * 3.6, 94 - height(turn * 3.6) * 62, 6, "hotBar") +
          t(50, 190, "0") +
          t(140, 190, "600") +
          t(230, 190, "1200") +
          t(320, 190, "1800") +
          t(410, 190, "回到 0") +
          t(230, 230, `表项 ${pos} → ${(pos + step) % 2400}`, "mint"),
      ),
      line(
        "每圈 " + count + " 次",
        "每次走 " + step + " 格",
        `${f * 1000} ÷ 50 = ${count}。2400 ÷ ${count} = ${step}。已走 ${i} 步${turn === 100 ? "，回到起点" : "。"}`,
      ),
    );
  },
  phase({ angle }) {
    const angles = [angle, angle - 120, angle + 120],
      pos = angles.map((a) => Math.round((((a + 360) % 360) / 360) * 2400));
    return sketch(
      "同一时刻的三相",
      svg(
        "A、B、C 对应表项 " + pos.join("、"),
        '<circle cx="127" cy="120" r="80" style="fill:none;stroke:#90b2bf;stroke-width:2"/>' +
          path("M16 120H237M127 13V227", "grid") +
          repeat(3, (i) => {
            const a = angles[i],
              dx = Math.cos(radians(a)),
              dy = -height(a);
            return `<g style="color:${["#62ebbe", "#ffbf86", "#a8c9ff"][i]}">${path(`M127 120l${80 * dx} ${80 * dy}`)}${dot(127 + 80 * dx, 120 + 80 * dy, 5)}${t(127 + dx * 101, 127 + dy * 101, "ABC"[i])}${t(272, 69 + i * 57, "ABC"[i] + "　" + pos[i] + " 格", "align-start")}</g>`;
          }),
      ),
      line(
        "A、B、C",
        "" + pos.join("、"),
        "三点间隔 120 度，也就是 800 格。每转 120 度，三个位置轮换一次。",
      ),
    );
  },
  pair({ wait }) {
    const x = 172,
      end = x + wait * 29;
    return sketch(
      "看一次交接",
      svg(
        "上路关，等 " + wait + " 微秒，下路开",
        box(x, 44, end - x, 152, "hotShade") +
          t(230, 29, `都关 ${wait} 微秒`, "warm") +
          t(33, 85, "上") +
          t(33, 178, "下") +
          path(`M60 55H${x}V102H425`, "signal") +
          path(`M60 192H${end}V145H425`, "whiteLine") +
          path(`M${x} 40V209M${end} 40V209`, "grid") +
          t(139, 232, "关掉上路") +
          t(342, 232, "打开下路"),
      ),
      line(
        "两路同时低",
        wait + " 微秒",
        wait
          ? "开得晚了，关的时刻不变。现在的图只放大一次从上到下的交接。"
          : "理想图上两边在同一时刻换班。",
      ),
    );
  },
  dead({ f, wait }) {
    const w = 50 / f,
      budget = w - wait,
      remaining = Math.max(0, budget),
      x = 115,
      scale = 42;
    const risk = budget < 0 ? "存在风险" : budget > 0 ? "有余量" : "临界";
    return sketch(
      "调制比固定为 0.9",
      svg(
        `指令 ${n(w)} 微秒，等待 ${wait} 微秒，理想剩余 ${n(remaining)} 微秒`,
        t(50, 55, "指令") +
          t(50, 121, "先等") +
          t(50, 184, "剩下") +
          box(x, 33, w * scale, 33, "activeBar") +
          box(x, 99, wait * scale, 33, "hotBar") +
          (remaining
            ? box(x + wait * scale, 162, remaining * scale, 33, "activeBar")
            : path(`M${x} 178h${scale * w}`, "grid")) +
          path(
            `M${x + scale * w} 16V207M${x + scale * wait} 83V207`,
            "whiteLine",
          ) +
          repeat(4, (i) => t(x + scale * i * 2, 232, i * 2)) +
          t(413, 232, "微秒"),
      ),
      line(
        "指令 " + n(w) + " 微秒",
        risk + " · 剩 " + n(remaining) + " 微秒",
        budget === 0
          ? "等待和指令刚好一样长。能否观察到边沿，仍需实测。"
          : budget < 0
            ? "等待还没结束，指令就到头了。理论有缺失风险。"
            : `${n(w)} − ${wait} ≈ ${n(remaining)} 微秒。可以再换一档比较。`,
      ),
    );
  },
});
const graph = (ys, x0, y0, w, h, cls = "signal") =>
  path(
    ys
      .map(
        (v, i) =>
          `${i ? "L" : "M"}${n(x0 + (i * w) / (ys.length - 1))} ${n(y0 - v * h)}`,
      )
      .join(""),
    cls,
  );
const frame = (title, lines, chosen) =>
  svg(
    title,
    lines
      .map(
        (txt, i) =>
          box(
            16,
            14 + i * 57,
            428,
            47,
            chosen === i ? "activeBar" : "emptyBar",
          ) +
          t(
            35,
            45 + i * 57,
            txt,
            chosen === i ? "align-start ink" : "align-start",
          ),
      )
      .join(""),
  );
Object.assign(examples, {
  board({ part }) {
    const names = ["电脑", "下载器", "芯片", "引脚"];
    const icon = [
      path("M29 91h58v42H29zM58 133v9m-16 0h32M49 105l-7 7 7 7M65 105l7 7-7 7"),
      path("M148 86h44v56h-44zM156 86V71h28v15M158 131h24m-19-32h14"),
      box(262, 91, 46, 46, "emptyBar") +
        repeat(5, (i) =>
          path(`M${269 + i * 8} 83v8m0 46v8M254 ${98 + i * 8}h8m46 0h8`),
        ) +
        dot(273, 102, 3, "activeBar"),
      repeat(
        3,
        (i) =>
          path(`M366 ${96 + i * 20}h50`) + dot(416, 96 + i * 20, 5, "hotBar"),
      ),
    ];
    return sketch(
      "程序走过的路",
      svg(
        "电脑经下载器把程序写进芯片。芯片控制引脚。",
        repeat(4, (i) =>
          t(
            [58, 170, 285, 400][i],
            34,
            ["写程序", "传进去", "运行", "输出"][i],
          ),
        ) +
          repeat(
            4,
            (i) =>
              `<g class="${part === i ? "flow" : "wire"}">${icon[i]}${t([58, 170, 285, 400][i], 184, names[i], part === i ? "mint" : "dim")}</g>`,
          ) +
          repeat(3, (i) => path(`M${104 + i * 112} 108l8 7-8 7`, "hotLine")) +
          t(230, 230, "开发板包含芯片和引出的连接点", "dim"),
      ),
      line(
        "你选了",
        names[part],
        [
          "用键盘写下指令，先翻译成芯片能执行的格式。",
          "把翻译好的程序通过线写进芯片，像把文件存到设备里。",
          "保存程序，通电后按指令决定何时开、何时关。",
          "芯片把电信号送到外面或从这里读进来。",
        ][part],
      ),
    );
  },
  pins({ out }) {
    const voltage = out ? 3.3 : 0;
    return sketch(
      "一端固定在 3.3 伏",
      svg(
        "电源通过电阻和板载灯接到输出脚",
        t(65, 53, "电源") +
          t(389, 53, "引脚") +
          t(65, 87, "3.3 V", "warm") +
          t(389, 87, voltage + " V", "mint") +
          `<g class="${out ? "wire" : "flow"}">${path("M65 131H124l7-11 12 22 12-22 12 22 12-22 6 11h60M305 131h84")}${dot(65, 131)}${dot(389, 131)}${dot(275, 131, 30, out ? "bulb" : "bright")}${path("M254 110l42 42m-42 0l42-42", "filament")}</g>` +
          t(154, 188, "限流电阻") +
          t(275, 188, "板载灯") +
          t(230, 229, "电流通路示意", "dim"),
      ),
      line(
        `3.3 − ${voltage} = ${n(3.3 - voltage)} 伏`,
        out ? "灯灭" : "灯亮",
        out
          ? "两端一样高，电流停下来了。"
          : "引脚拉低，电流从电源经过电阻和灯流向引脚。",
      ),
    );
  },
  bits(v) {
    const bits = ["a", "b", "c", "d"].map((k) => v[k]);
    const num = bits.reduce((s, x, i) => s + x * (8 >> i), 0);
    return sketch(
      "四个二进制位",
      svg(
        bits.join(""),
        repeat(
          4,
          (i) =>
            t(80 + i * 100, 43, 8 >> i) +
            box(41 + i * 100, 65, 78, 78, bits[i] ? "activeBar" : "emptyBar") +
            t(80 + i * 100, 115, bits[i], bits[i] ? "big ink" : "big"),
        ) +
          t(
            230,
            204,
            bits.map((b, i) => b * (8 >> i)).join(" + ") + " = " + num,
            "big",
          ),
      ),
      line(
        "二进制 " + bits.join(""),
        "平时写作 " + num,
        "从右往左看，写着 1 的位置才算。换成十六进制，写作 0x" +
          num.toString(16).toUpperCase() +
          "。",
      ),
    );
  },
  code({ f, row }) {
    const result = Math.trunc(1000000 / f);
    return sketch(
      "按顺序读代码",
      frame(
        "C 函数分为四行",
        [
          "int run(void) {",
          "    int hz = " + f + ";",
          "    return 1000000 / hz;",
          "}",
        ],
        row - 1,
      ),
      line(
        "第 " + row + " 行",
        ["找到 run", "hz 里装着 " + f, "交回整数 " + result, "函数到这里结束"][
          row - 1
        ],
        [
          "小括号里写 void，表示这次不用传入参数。",
          "先给整数起名字，再把右边的值存进去。",
          `1000000 ÷ ${f} ≈ ${n(1000000 / f)}。只保留整数部分。`,
          "大括号标记范围。结果已经由上一行的 return 交回。",
        ][row - 1],
      ),
    );
  },
  divide({ d, first }) {
    const a = first ? d * 3600 : Math.floor(d / 100),
      b = first ? Math.floor(a / 100) : a * 3600;
    return sketch(
      "用整数做两步计算",
      svg(
        "第一步得 " + a + "，第二步得 " + b,
        t(230, 40, "总共 3600 格，取 " + d + "%") +
          box(38, 65, 384, 58, "emptyBar") +
          t(
            230,
            101,
            (first ? `3600 × ${d}` : `${d} ÷ 100`) + " → " + a,
            "warm",
          ) +
          t(
            230,
            169,
            (first ? `${a} ÷ 100` : `${a} × 3600`) + " → " + b,
            "big",
          ) +
          box(40, 202, 380, 20, "emptyBar") +
          box(40, 202, (380 * b) / 3600, 20, "activeBar"),
      ),
      line(
        "应该得到 " + d * 36 + " 格",
        "程序得到 " + b + " 格",
        b === d * 36
          ? "本次计算没有损失。"
          : "第一步整数相除时就丢掉了小数部分。",
      ),
    );
  },
  clock({ divider, us }) {
    const speed = 72 / divider;
    return sketch(
      "放大看前 12 拍",
      svg(
        "每 " + divider + " 拍记一次",
        t(230, 44, "上面是时钟拍子") +
          repeat(12, (i) => box(51 + 30 * i, 66, 23, 26, "hotBar")) +
          repeat(
            12 / divider,
            (i) =>
              box(
                51 + 30 * i * divider,
                119,
                30 * divider - 7,
                36,
                "activeBar",
              ) +
              t(62 + 30 * i * divider + 15 * (divider - 1), 145, i + 1, "ink"),
          ) +
          t(230, 202, `分成 ${12 / divider} 组，记 ${12 / divider} 次`),
      ),
      line(
        "每微秒 " + speed + " 次",
        us + " 微秒记 " + speed * us + " 次",
        `${us} 微秒 × 72 拍 ÷ ${divider} = ${speed * us} 次。分频设置 PSC = ${divider - 1}。`,
      ),
    );
  },
  count({ way, at }) {
    const levels = Array.from({ length: 9 }, (_, i) =>
      way ? Math.min(i, 8 - i) : i % 8,
    );
    const y = way ? 31 : 18;
    return sketch(
      "从 0 出发，走完 8 步",
      svg(
        "走了 " + at + " 步，当前数值 " + levels[at],
        scale(8, 49, 132) +
          graph(levels, 50, 180, 360, y) +
          repeat(
            9,
            (i) =>
              dot(
                50 + 45 * i,
                180 - y * levels[i],
                i === at ? 8 : 4,
                i === at ? "hotBar" : "whiteDot",
              ) +
              t(
                50 + 45 * i,
                159 - y * levels[i],
                levels[i],
                i === at ? "warm" : "dim",
              ),
          ) +
          t(230, 227, "横向每格走 1 步"),
      ),
      line(
        "走了 " + at + " 步",
        "当前读数 " + levels[at],
        way
          ? "0 走到 4 花了 4 步，再走 4 步才回到 0。"
          : "0 到 7 有 8 个读数，第 8 步回到 0。",
      ),
    );
  },
  compare({ threshold: k }) {
    const a = 50 + 45 * k,
      b = 410 - 45 * k;
    return sketch(
      "橙线控制翻转",
      svg(
        "两段各高 " + k + " 步",
        scale(8, 35, 177) +
          path("M50 132L230 32L410 132", "signal") +
          path(`M50 ${132 - k * 25}h360`, "hotLine") +
          t(24, 138 - k * 25, k, "warm") +
          t(230, 21, 4) +
          dot(a, 132 - k * 25, 6, "hotBar") +
          dot(b, 132 - k * 25, 6, "hotBar") +
          path(`M50 163H${a}v42H${b}v-42H410`, "signal") +
          t(24, 170, "高") +
          t(24, 211, "低") +
          t(230, 238, "一轮共 8 步"),
      ),
      line(
        "高 " + k + " + " + k + " 步",
        "占空比 " + k * 25 + "%",
        "两边各多走一步，中间的低电平就少两步。",
      ),
    );
  },
});
const repeat = (count, fn) =>
  Array.from({ length: count }, (_, i) => fn(i)).join("");
function pulse(x, y, w, h, d, cls = "signal") {
  if (d === 0 || d === 1)
    return path(`M${x} ${y + (d === 1 ? 0 : h)}h${w}`, cls);
  return path(`M${x} ${y + h}v-${h}h${w * d}v${h}h${w * (1 - d)}`, cls);
}
const scale = (count, y = 52, h = 104) =>
  repeat(count + 1, (i) =>
    path(`M${50 + (360 * i) / count} ${y}v${h}`, "grid"),
  );
function strip(high, y = 162) {
  return repeat(8, (i) =>
    box(51 + 45 * i, y, 42, 26, i < high ? "activeBar" : "emptyBar"),
  );
}
Object.assign(examples, {
  ground({ red, black }, model) {
    const diff = n((red - black) * 3.3);
    const top = red ? 57 : 195,
      bottom = black ? 57 : 195;
    return sketch(
      "把电压表接到两点",
      model
        ? model()
        : svg(
            "红笔和黑笔的落点",
            path("M84 57V111M84 138V195M54 111H114M68 138H100", "battery") +
              dot(84, 57, 7) +
              dot(84, 195, 7) +
              t(84, 36, "正极 +") +
              t(84, 229, "负极 −") +
              box(229, 64, 206, 122, "emptyBar") +
              t(332, 106, "电压表") +
              t(332, 154, diff + " V", "big mint") +
              path(`M229 92C165 92 172 ${top} 84 ${top}`, "hotLine") +
              path(`M229 160C183 158 132 ${bottom} 84 ${bottom}`, "whiteLine") +
              t(194, 68, "红笔", "warm") +
              t(194, 199, "黑笔"),
          ),
      line(
        "红笔 − 黑笔",
        `${red * 3.3} − ${black * 3.3} = ${diff} 伏`,
        diff === 0
          ? "两笔放在同一点。电池仍有电，表测得的是零。"
          : diff < 0
            ? "红笔接在电势较低的一端，读数变负。"
            : "黑笔作为起点，红笔比它高 3.3 伏。",
      ),
    );
  },
  wave({ at }) {
    const up = (at - 1) % 4 < 2,
      x = 50 + 45 * (at - 0.5);
    return sketch(
      "一格是四分之一秒",
      svg(
        "前两格亮，后两格灭，再重复一遍",
        repeat(8, (i) =>
          dot(50 + 45 * (i + 0.5), 37, 13, i % 4 < 2 ? "bright" : "bulb"),
        ) +
          scale(8, 72, 109) +
          pulse(50, 80, 180, 92, 0.5) +
          pulse(230, 80, 180, 92, 0.5) +
          t(24, 86, "亮") +
          t(24, 178, "灭") +
          path(`M${x} 58V194`, "whiteLine") +
          dot(x, up ? 80 : 172, 6, "whiteDot") +
          repeat(8, (i) =>
            t(50 + 45 * (i + 0.5), 220, i + 1, i === at - 1 ? "warm" : "dim"),
          ),
      ),
      line(
        "第 " + at + " 格",
        up ? "亮 · 线在高处" : "灭 · 线在低处",
        `从左往右读。第 ${at} 格和第 ${at > 4 ? at - 4 : at + 4} 格，在各自的一轮里位置相同。`,
      ),
    );
  },
  duty({ cells }) {
    const d = cells / 8;
    return sketch(
      "每轮总共 8 格",
      svg(
        "亮 " + cells + " 格，灭 " + (8 - cells) + " 格",
        t(230, 31, `高 ${cells} 格　　　 低 ${8 - cells} 格`) +
          scale(8, 47, 97) +
          pulse(50, 50, 360, 87, d) +
          strip(cells) +
          repeat(8, (i) => t(50 + 45 * (i + 0.5), 218, i + 1, "dim")),
      ),
      line(
        "占空比",
        `${cells} ÷ 8 = ${100 * d}%`,
        d === 0 || d === 1
          ? "现在没有高低切换，波形变成一条平线。"
          : `每轮还是 8 格。亮 ${cells} 格，剩下 ${8 - cells} 格是灭。`,
      ),
    );
  },
  frequency({ hz }) {
    return sketch(
      "总时间固定为 1 秒",
      svg(
        "一秒内重复 " + hz + " 轮",
        t(230, 34, `${hz} 轮，每轮 ${n(1000 / hz, 2)} 毫秒`) +
          scale(hz) +
          repeat(
            hz,
            (i) =>
              pulse(50 + (i * 360) / hz, 61, 360 / hz, 87, 0.5) +
              t(50 + ((i + 0.5) * 360) / hz, 188, i + 1, "mint"),
          ) +
          t(50, 229, "0 秒") +
          t(410, 229, "1 秒"),
      ),
      line(
        "一轮时间",
        `1000 ÷ ${hz} ≈ ${n(1000 / hz, 2)} 毫秒`,
        "每一对高和低合起来算一轮。下面的数字是轮次。",
      ),
    );
  },
  units({ f, d }) {
    const T = 1000 / f,
      hi = n((T * d) / 100, 3),
      lo = n((T * (100 - d)) / 100, 3);
    return sketch(
      "每次放大一整轮",
      svg(
        "高 " + hi + " 微秒，低 " + lo + " 微秒",
        t(230, 32, `一轮 ${n(T)} 微秒`) +
          scale(4, 48, 119) +
          pulse(50, 61, 360, 90, d / 100) +
          t(22, 67, "高") +
          t(22, 157, "低") +
          box(50, 179, 360, 13, "emptyBar") +
          box(50, 179, 3.6 * d, 13, "activeBar") +
          t(50, 225, "0", "align-start") +
          t(410, 225, n(T) + " 微秒", "align-end"),
      ),
      line(
        "低 " + lo + " 微秒",
        "高 " + hi + " 微秒",
        `① 整轮　1 000 000 ÷ ${f * 1000} ≈ ${n(T)} 微秒。<br>② 高电平　整轮 × ${d} ÷ 100 ≈ ${hi} 微秒。`,
      ),
    );
  },
});
