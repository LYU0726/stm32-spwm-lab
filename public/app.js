import {
  pages,
  pageById,
  locate,
  checks,
  milestones,
  routes,
  learningPlan,
  validLocation,
} from "./navigation.mjs";
import {
  append,
  receive,
  qualifies,
  confirmedConfig,
  planRetest,
} from "./evidence.mjs";
import { archiveSession, makeBackup } from "./archive.mjs";
import { guideUI, newGuide, validGuide, firstProgram } from "./guide.mjs";
const $ = (q) => document.querySelector(q),
  esc = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;")
      .replaceAll(">", "&gt;"),
  ico = (n) => `<i data-lucide="${n}"></i>`;
const paired = location.hash.slice(1);
const client = Array.from(crypto.getRandomValues(new Uint32Array(3))).join("-");
const api = async (url, data) => {
  let r = await fetch("/" + url, {
    headers: {
      "Content-Type": "application/json",
      ...(paired ? { "X-Pair": paired } : {}),
    },
    ...(data === undefined
      ? {}
      : { method: "POST", body: JSON.stringify(data) }),
  });
  let j = await r.json();
  if (!r.ok) throw Error(j.error || "请求失败");
  return j;
};
let { id, value } = await api("state"),
  s = {
    hz: 10000,
    duty: 50,
    step: 0,
    tab: 0,
    level: 0,
    attempts: [],
    clk: 72,
    arr: 3600,
    psc: 0,
    ccr: 1800,
    code: firstProgram(10000),
    page: 0,
    on: false,
    guess: "",
    ...value,
    guide:
      validGuide(value.guide) && value.guide !== undefined
        ? value.guide
        : newGuide(!id),
  },
  queue = Promise.resolve(),
  pending = 0;
function save() {
  pending++;
  $("#save").textContent = "保存中";
  if (paired && s.notes.length > 10000) {
    pending--;
    $("#save").textContent = "超过 10000 字符，未保存";
    return queue;
  }
  let value = paired ? { client, notes: s.notes } : structuredClone(s);
  delete value.error;
  queue = queue
    .then(() => api("state", { id, value }))
    .then((x) => {
      delete s.error;
      id = x.id;
    })
    .catch((e) => {
      toast(e.message);
      s.error = e.message;
    })
    .finally(() => {
      if (!--pending) $("#save").textContent = s.error || "已保存";
    });
  return queue;
}
let timeout;
function toast(t) {
  $("#toast").textContent = t;
  clearTimeout(timeout);
  timeout = setTimeout(() => ($("#toast").textContent = ""), 4200);
}
const btn = (a, t, cls = "", attrs = "") =>
    `<button type="button" class="${cls}" data-a="${esc(a)}" ${attrs}>${t}</button>`,
  input = (k, t, attr = "") =>
    `<label>${t}<input aria-label="${t}" data-k="${k}" value="${esc(s[k])}" ${attr}></label>`;
const render = {
  wave,
  program,
  board,
  sim,
  research,
  course,
  study,
  thesis,
  defense,
  settings,
};
const titleOf = (key) => pageById[locate(key).page].title;
const actions = {
  toggle() {
    s.on = !s.on;
  },
  open(target) {
    $("dialog").close();
    Object.assign(s, locate(target));
    actions.go(s.page);
  },
  go(i) {
    $("aside").classList.remove("open");
    if (s.guide) s.guide.open = false;
    s.page = +i;
    scrollTo(0, 0);
  },
};
const guide = guideUI({
  btn,
  ico,
  esc,
  modal: (h) => modal(h),
  icons,
  state: () => s,
  draw,
  save,
  open: actions.open,
  paired,
});
actions.learn = guide.perform;
function setMenu(open) {
  const nav = $("aside");
  nav.classList.toggle("open", open);
  const button = $('header [data-a="menu"]');
  button?.setAttribute("aria-expanded", String(open));
  if (open) nav.querySelector('[aria-label="关闭菜单"]').focus();
  else button?.focus();
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("aside.open") && !$("dialog").open) {
    setMenu(false);
    return;
  }
  if (e.altKey && e.key.toLowerCase() === "w" && !$("dialog").open) {
    e.preventDefault();
    actions.learn("words");
  }
  if (e.key === "Enter" && !e.isComposing && e.target.id === "g-answer") {
    e.preventDefault();
    document
      .querySelector('[data-a="learn:solve:' + e.target.dataset.step + '"]')
      .click();
  }
});
function lamp() {
  return `<h2>开关与电平</h2>${input("guess", "开关预测", 'placeholder="闭合开关，会发生什么？"')}${btn("toggle", "切换开关")}<p>${s.on ? "高电平 · 3.3 V" : "低电平 · 0 V"}</p>`;
}
function icons() {
  lucide.createIcons();
}
function draw() {
  guide.stopMotion();
  s.ratio ??= 66;
  document.body.style.setProperty("--split", s.ratio / (100 - s.ratio) + "fr");
  document.body.className =
    (s.theme === "深色" ||
    (s.theme === "系统" && matchMedia("(prefers-color-scheme: dark)").matches)
      ? "dark "
      : "") +
    (s.focus ? "focus " : "") +
    (s.show ? "show " : "") +
    (s.layout === "单列" ? "single " : "") +
    (s.guide.open ? "exploring " : "") +
    (s.quiet ? "quiet" : "");
  document.body.style.setProperty(
    "--anim",
    s.quiet ? "none" : "background .16s",
  );
  $("aside").innerHTML =
    `<div class="brand"><svg viewBox="0 0 42 42" width="38"><rect width="42" height="42" rx="11" fill="#ef562e"/><path d="M6 24h7V12h9v18h8V18h6" fill="none" stroke="white" stroke-width="3.3" stroke-linejoin="round"/></svg>光轨 <small>LAB</small></div><div class="group">学习工作台</div>` +
    guide.pathButton() +
    (s.guide.open
      ? btn("learn:lab", ico("arrow-up-right") + "直接进实验室", "exp-lab")
      : "") +
    pages
      .map(
        ({ title: t, icon: i, page: n }) =>
          (n === 4
            ? '<div class="group">研究空间</div>'
            : n === 8
              ? '<div class="group">个人中心</div>'
              : "") +
          btn(
            "go:" + n,
            ico(i) + t,
            !s.guide.open && s.page === n ? "active" : "",
          ),
      )
      .join("");
  $("aside .brand").insertAdjacentHTML(
    "beforeend",
    btn("menu", ico("x"), "mobile plain dismiss", 'aria-label="关闭菜单"'),
  );
  const menuButton = btn(
    "menu",
    ico("menu"),
    "mobile",
    'aria-label="菜单" aria-expanded="' +
      $("aside").classList.contains("open") +
      '"',
  );
  const pairLabel = "配对复习 · 仅回传笔记";
  const place = s.guide.open
    ? `<b class="exp-brand">光轨 <small>LAB</small></b>${paired ? '<span class="exp-pair">' + pairLabel + "</span>" : ""}`
    : `<b>STM32</b> <span class="muted">/</span> 三相 SPWM <span class="tag">${paired ? pairLabel : "本地学习"}</span>`;
  $("header").innerHTML =
    `<div class="row">${menuButton}${place}</div>${s.guide.open ? guide.tools() : ""}
    <div class="row">${ico("cloud-check")}<span id="save">${pending ? "保存中" : esc(s.error) || "已保存"}</span> ${btn("theme", ico("sun-moon"), "plain", 'aria-label="切换明暗"')}${btn("focus", ico(s.focus ? "minimize" : "maximize"), "plain", 'aria-label="专注模式"')}</div>`;
  $("main").innerHTML = s.guide.open
    ? guide.page()
    : `<div class="title"><div><div class="eyebrow">${["01　/　PWM FOUNDATION", "02　/　C WORKSHOP"][s.page] || "STM32　/　LAB 0" + (s.page + 1)}</div><h1>${pageById[s.page].title}</h1></div>${s.page === 0 ? tabs("level", ["入门", "专业", "答辩"]) : ""}</div>` +
      guide.bridge() +
      render[pageById[s.page].key]();
  icons();
  mount();
}
document.addEventListener("click", async (e) => {
  let el = e.target.closest("[data-a]");
  if (!el) return;
  if (s.sound) tone(680, 0.05);
  let [key, ...args] = el.dataset.a.split(":");
  if (
    paired &&
    ["history", "backup", "connect", "config", "capture", "restore"].includes(
      key,
    )
  )
    return toast("仅电脑本机可用");
  try {
    if ((await actions[key](...args)) === false) return;
    draw();
    save();
  } catch (err) {
    toast(err.message);
    console.error(err);
  }
});
document.addEventListener("input", (e) => {
  let el = e.target,
    k = el.dataset.k;
  if (!k) return guide.input(el);
  s[k] =
    el.type === "checkbox"
      ? el.checked
      : ["range", "number"].includes(el.type)
        ? +el.value
        : el.value;
  live(k);
  save();
});
const num = (n, d = 3) => Number(n.toFixed(d)),
  tabs = (k, list) =>
    '<div class="tabs">' +
    list
      .map((t, i) => btn("set:" + k + ":" + i, t, s[k] === i ? "sel" : ""))
      .join("") +
    "</div>",
  area = (k, t, ph = "", rows = 3) =>
    `<label>${t}<textarea data-k="${k}" aria-label="${t}" rows="${rows}" placeholder="${ph}">${esc(s[k])}</textarea></label>`,
  select = (k, t, list) =>
    `<label>${t}<select data-k="${k}" aria-label="${t}">${list.map((v) => `<option ${s[k] === String(v) ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>`,
  check = (k, t) =>
    `<label class="row"><input type=checkbox data-k="${k}" ${s[k] ? "checked" : ""}>${t}</label>`,
  panel = (t, h) => `<section><h2>${t}</h2>${h}</section>`,
  note = (t) => `<div class="note">${t}</div>`,
  modal = (html) => {
    let d = $("dialog");
    d.innerHTML = btn("close", "关闭 ×", "right") + html;
    d.showModal();
    icons();
    return false;
  };
let play;
Object.assign(actions, {
  menu() {
    setMenu(!$("aside.open"));
    return false;
  },
  theme() {
    s.theme = document.body.classList.contains("dark") ? "浅色" : "深色";
  },
  focus() {
    s.focus = !s.focus;
  },
  set(k, i) {
    s[k] = +i;
  },
  close() {
    $("dialog").close();
    return false;
  },
  term(t) {
    s.termsSeen = true;
    save();
    return modal(
      "<h2>" +
        t +
        "</h2>" +
        terms[t][0] +
        "<p>继续补习 " +
        btn("term:" + terms[t][1], terms[t][1]) +
        "</p><details><summary>自检 · " +
        terms[t][2] +
        "</summary>" +
        terms[t][3] +
        "</details>",
    );
  },
  reset() {
    s.duty = 50;
    s.hz = 10000;
  },
  event(n) {
    s.step = Math.max(0, s.step + +n);
  },
  fault() {
    s.fault = !s.fault;
    s.step = 0;
  },
  play() {
    if (play) {
      clearInterval(play);
      play = null;
    } else
      play = setInterval(() => {
        if (s.guide?.open || s.page || s.tab !== 1) {
          clearInterval(play);
          play = null;
          return;
        }
        s.step++;
        $("#counter").innerHTML = timerResult();
      }, 850);
    $('[data-a="play"]').textContent = play ? "暂停" : "慢放";
    save();
    return false;
  },
  submit() {
    if (!valid() || s.answer === "" || s.answer == null || !s.explain?.trim())
      return (toast("请先填写计算值和解释，再提交。"), false);
    let ok = Math.abs(s.answer - (1e4 * s.duty) / s.hz) < 0.01,
      key = s.hz + "/" + s.duty;
    s.attempts.push({
      at: Date.now(),
      key,
      ok,
      help: !!s.help && (!s.hintKey || s.hintKey === key),
      explain: s.explain,
      result: s.answer,
    });
    s.result = ok
      ? "计算正确，解释待复核。"
      : "再试一次。先把 Hz 换算成 μs，再乘以比例。";
  },
  hint() {
    s.help = true;
    s.hintKey = s.hz + "/" + s.duty;
    save();
    return modal(
      "<h2>提示</h2>用 1 000 000 除以 Hz，再乘以占空比的小数形式。本次记录为提示后作答。",
    );
  },
  variant() {
    const lastDuty = s.duty;
    s.duty = 17 + Math.floor(Math.random() * 67);
    if (s.duty === lastDuty) s.duty = lastDuty === 83 ? 17 : lastDuty + 1;
    s.hz = 12500;
    s.answer = "";
    s.explain = "";
    s.result = "";
    s.help = false;
    delete s.hintKey;
  },
  async compile() {
    if (paired) return (toast("仅电脑本机可编译"), false);
    let el = $("#out");
    el.textContent = "编译中…";
    let code = s.code,
      answer = await api("compile", { code });
    el.textContent = answer.text;
    s.compiled = { code, text: answer.text };
    save();
    return false;
  },
});
const terms = {
  占空比: [
    "一个周期里，高电平时间占多少。75 μs ÷ 100 μs = 75%。",
    "频率",
    "高电平 30 μs，周期 60 μs 呢？",
    "50%",
  ],
  频率: [
    "每秒重复几次，单位 Hz。1 kHz 就是每秒 1000 次。",
    "周期",
    "10 kHz 等于多少 Hz？",
    "10 000 Hz",
  ],
  周期: [
    "从这一次上升沿到下一次上升沿所用时间 T = 1/f。",
    "微秒",
    "50 Hz 的周期？",
    "20 ms",
  ],
  微秒: [
    "1 秒 = 1000 毫秒 = 1 000 000 微秒。符号 μs。",
    "占空比",
    "0.001 秒有多长？",
    "1000 μs",
  ],
};
const valid = () => s.hz > 0 && s.hz <= 1e7 && s.duty >= 0 && s.duty <= 100;
function trace() {
  if (!valid())
    return "<p>频率必须大于 0 且不超过 10 MHz，占空比限 0～100%。</p>";
  let d = s.duty / 100,
    T = 1e6 / s.hz,
    w = 320 * d,
    x = 60 + w,
    path = [0, 1]
      .map((i) => `M${60 + i * 320} 180 v-120 h${w} v120 h${320 - w}`)
      .join(" ");
  if (d === 0 || d === 1) path = "M60 " + (d ? 60 : 180) + " H700";
  const tickLabel = (value) => {
    const v = num(value, 2);
    if (v >= 1e6) return num(v / 1e6, 2) + " s";
    if (v >= 1000) return num(v / 1000, 1) + " ms";
    if (value < 1 && value > 0) return num(value * 1000, 1) + " ns";
    return v + " μs";
  };
  return `<svg id="plot" viewBox="-42 -23 815 288" aria-label="两个周期的 PWM 仿真波形"><defs><pattern id="grid" width="32" height="30" x="60" patternUnits="userSpaceOnUse"><path d="M32 0H0V30" fill="none" stroke="#394952"/></pattern><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#48edc6" stop-opacity=".18"/><stop offset="1" stop-color="#48edc6" stop-opacity=".01"/></linearGradient></defs>
<path fill="url(#grid)" d="M60 0h640v210H60z"/><path stroke="#607680" stroke-dasharray="3 5" d="M60 60H700M60 180H700M380 0v210"/>
<g fill="#a2b3bb" font-size="14"><text x="47" y="68" text-anchor="end">3.3 V</text><text x="47" y="188" text-anchor="end">0 V</text>${Array.from({ length: 5 }, (_, i) => `<text x="${60 + i * 160}" y="243" text-anchor="middle">${tickLabel((i * T) / 2)}</text>`).join("")}</g>
<path d="M60 60h${w}v120H60z M380 60h${w}v120H380z" fill="url(#wash)"/><path d="${path}" fill="none" stroke="#59e9be" stroke-width="3" stroke-linejoin="round"/>
<path d="M${x} 34V206" stroke="#ff9769" stroke-dasharray="5 4"/><g transform="translate(${x} 60)"><circle r="13" fill="#ff7744" opacity=".22"/><circle r="7" fill="#ff7744" stroke="white" stroke-width="2"/><rect x="-88" y="-77" width="176" height="42" rx="6" fill="#fe8657"/><text y="-47" fill="#1d2529" text-anchor="middle" font-size="14">${tickLabel(d * T)}</text></g></svg>
<div class="meters">${[
    ["周期 T", num(T) + " μs"],
    ["高电平 t_on", num(T * d) + " μs"],
    ["低电平 t_off", num(T * (1 - d)) + " μs"],
  ]
    .map(([a, b]) => `<div>${a}<strong>${b}</strong></div>`)
    .join("")}</div>${!d || d === 1 ? "恒定电平，没有可观测的周期边沿。" : ""}`;
}
function wave() {
  return (
    `<div class="bar">${["开关与波形", "计数追踪", "独立挑战", "故障复盘"].map((t, i) => btn("set:tab:" + i, t, i === s.tab ? "chosen" : "")).join("")}</div>` +
    [intro, timer, challenge, debug][s.tab]()
  );
}
function intro() {
  return `<div class="split"><div><article class="scope"><div class="between"><b><em>CH 1</em> PWM 输出</b><span>●　仿真运行中</span></div><div id="trace">${trace()}</div></article>${panel("参数调节 " + btn("reset", ico("rotate-ccw") + "复位", "right plain"), `<div class="cols">${input("hz", "频率 (Hz)", "type=number min=1")}${input("duty", "占空比 (%)", "type=number min=0 max=100 step=any")}</div><input aria-label="拖动占空比" type=range min=0 max=100 data-k=duty value="${s.duty}"><div class="between muted"><small>0%　常关</small><small>拖动波形上的橙点</small><small>常开　100%</small></div>`)}</div>
<section class="lesson"><div class="eyebrow">STEP 01　/　04</div><h2>从一盏灯理解 PWM</h2><p>${["把开关反复打开、关上。每一轮都一样长，亮的时间越久，看起来就越亮。", "脉宽调制（PWM）用高电平持续时间编码比例。图中为边沿对齐的理想逻辑信号。", "试着解释，频率不变时为什么亮度会变？请区分平均电压、峰值和负载响应。"][s.level]}</p>
<div class="circuit ${s.on ? "lit" : ""}"><svg viewBox="0 0 270 113"><path d="M35 46V19H88M128 19H228V94H35V65M20 46H50M26 65H44M88 19L128 ${s.on ? 19 : 3}" fill="none" stroke="currentColor" stroke-width="3"/><g fill="currentColor"><circle cx="88" cy="19" r="5"/><circle cx="128" cy="19" r="5"/></g><circle cx="228" cy="54" r="24" fill="var(--lamp)" stroke="currentColor" stroke-width="3"/><path d="M211 37l34 34m0-34l-34 34" stroke="currentColor" stroke-width="2"/><text x="61" y="63" font-size="17" fill="currentColor">3.3 V</text></svg><div class="between">${btn("toggle", "切换开关")}<b>${s.on ? "高电平 · 3.3 V" : "低电平 · 0 V"}</b></div></div>
${input("guess", "开关预测", 'placeholder="闭合开关，会发生什么？"')}
<p>上面是一次开关。左侧波形把它反复播放。试着将 ${btn("term:占空比", "占空比", "link")} 调到 75%，观察高电平的宽度。</p>
${note('<b>高电平时间 = 周期 × 占空比</b><div id="formula">' + formula() + "</div>")}${btn("primer", "零基础起点", "link")}<small>灯是类比，真实亮度也受驱动和视觉响应影响。请勿直接用引脚带灯。</small>
${btn("set:tab:1", "下一步　计数追踪 " + ico("arrow-right"), "primary wide")}</section></div>`;
}
function formula() {
  return valid()
    ? num(1e6 / s.hz) +
        " μs × " +
        s.duty +
        "% = " +
        num((10000 * s.duty) / s.hz) +
        " μs"
    : "请检查参数";
}
function timerResult() {
  let { clk, arr, psc, ccr, step } = s;
  if (!(
    clk > 0 &&
    arr >= 1 &&
    ccr >= 0 &&
    ccr <= arr &&
    psc >= 0 &&
    [arr, ccr, psc].every(Number.isInteger)
  ))
    return "请核对时钟、分频和 0 ≤ CCR ≤ ARR";
  let a = arr * (s.fault ? 2 : 1),
    f = (clk * 1000) / (2 * a * (psc + 1)),
    v = step < 4 ? Math.round((a * s.duty) / 100) : ccr,
    phase = step % 4,
    cnt = [0, v, a, v][phase],
    tick = Math.floor(step / 4) * 2 * a + [0, v, a, 2 * a - v][phase];
  return `<h2>${num(f)} kHz　·　${num((tick * (psc + 1)) / clk)} μs</h2><p>${["谷底更新", "上数比较", "峰顶转向", "下数比较"][phase]}　CNT = ${cnt}　输出 ${v === 0 ? "低" : v === a ? "满量程边界" : phase === 1 || phase === 2 ? "低" : "高"}</p>${counterPlot(a, v, tick)}<progress value="${cnt}" max="${a}"></progress><p>当前 ARR ${a}　生效 CCR ${v}　预装载 ${ccr}</p><code>TIM1→CCR1 = ${ccr}　0b${ccr.toString(2).padStart(16, "0")}</code><p>CMS = 01（中心对齐） · OC1PE = 1 · RCR = 1。假定首次有效更新位于谷底。第 0 拍沿用上一页比例，第 1 拍写入，下一谷底统一生效。RCR 若为 0，两端都可能更新，导致一周期混入两次采样。</p>`;
}
function timer() {
  return panel(
    "把一次往返算清楚",
    `<p>计数器像走楼梯，从 0 走到 ARR 再回来。预分频 PSC 决定每步耗时，比较值 CCR 决定翻转位置。频率 = 时钟 ÷ (PSC + 1) ÷ (2 × ARR)。</p><div class="cols">${["clk", "psc", "arr", "ccr"].map((k, i) => input(k, ["时钟 (MHz)", "PSC", "ARR", "下一 CCR"][i], "type=number")).join("")}</div><article class="scope" id="counter">${timerResult()}</article><div class="row">${btn("event:-1", "上一事件")}${btn("event:1", "下一事件", "primary")}${btn("play", play ? "暂停" : "慢放")}${btn("fault", s.fault ? "修复计数周期" : "注入减半故障")}${btn("open:editor", "调试 C 函数")}</div>`,
  );
}
function debug() {
  return panel(
    "为什么测到 5 kHz？",
    `${btn("drill", "开始故障演练")} ${btn("repair", "复测修复")}${s.drill ? note("故障时 5000 Hz · ARR 7200" + (s.drill === 2 ? " → 修复后 10000 Hz · ARR 3600" : "")) + counterPlot(s.arr, s.arr / 2, 0) : ""}<p>在计数追踪里注入故障。先记录预期和实际频率，检查上下计数是否各走了一遍。</p>${area("hyp", "我的假设")}${btn("set:tab:1", "回到计数追踪")}${["先比较一个周期有几段。", "检查实际 ARR 是否翻倍。", "在 72 MHz、PSC=0 时恢复 ARR=3600，对照 5 → 10 kHz。"].map((t, i) => "<details><summary>提示 " + (i + 1) + "</summary>" + t + "</details>").join("")}${area("oral", "复测后，向评委解释为什么要除以 2")}${btn("ask", "继续追问")}${s.follow ? note(s.follow) : ""}`,
  );
}
actions.ask = () => {
  s.follow = /上下|往返|下数/.test(s.oral)
    ? "若改成单向计数，ARR 还应该是 3600 吗？"
    : "请画出从 0 回到 0 的完整路径，标出峰顶。";
};
function challenge() {
  return panel(
    "独立求出高电平时间",
    `<p>频率 ${s.hz} Hz，占空比 ${s.duty}%。先预测，再计算到 0.01 μs。向同学解释理由。</p>${input("answer", "高电平时间 (μs)", "type=number step=any")}${area("explain", "我的解释")}<div class="row">${btn("submit", "提交挑战", "primary")}${btn("hint", "查看提示")}${btn("variant", "换题")}</div>${s.result ? note(s.result) : ""}<p>独立计算通过 ${independentPassCount()} 组 · 实板待验证</p>${s.attempts
      .slice()
      .reverse()
      .map(
        (x) =>
          `<p>${x.key}　${esc(x.result)} μs　${x.ok ? "正确" : "复习周期换算"}　${x.help ? "提示后" : "独立提交"}　${esc(x.explain)}</p>`,
      )
      .join("")}`,
  );
}
function program() {
  return (
    bar("codeTab", ["离线 C 练习", "比较值实训", "指针与缓冲"]) +
    (s.codeTab === 1
      ? practice()
      : s.codeTab === 2
        ? bufferLab()
        : `<div class="split">${panel("01　计算一个周期", "<p>把频率 10000 改为 8000，再运行。int 表示整数，等号把结果存进变量，return 交回答案。整数相除会截掉小数。</p>" + area("code", "C 源码", "", 10) + btn("compile", "编译运行", "primary") + '<pre id="out">' + esc(s.compiled?.text || "等待编译") + "</pre><small>Clang 18 → WebAssembly · 无设备或文件导入 · 内存上限 1 MiB · 运行限时 700 ms。纯计算 C，入口 int run(void)。越界等未定义行为不可依赖。</small>")}${panel("02　从比例到比较值", `<p>把 75% 写成整数 75。先乘再除，才能保留精度。对比这两种写法。</p>${btn("sample:0", "先乘再除")}${btn("sample:1", "先除再乘")}${btn("sample:2", "从空白独写")}${btn("sample:3", "数组与指针")}${s.code === samples[3] ? input("startIdx", "起始索引", "type=number placeholder=2388") + input("idxStep", "步长", "type=number placeholder=12") + btn("wrap", s.noWrap ? "恢复回绕" : "移除回绕") + '<div id="wrap">' + wrapExample() + "</div>" : ""}<div id="stepper">${stepper()}</div>${btn("line", "单步")}${btn("back", "回退")}<p>教学模型仅跟踪内置示例。编辑后请使用真实编译。内存按小端表示，B0 是最低字节。</p>`)}</div>`)
  );
}
const samples = [
  "int run(void){\n int arr=3600, d=75;\n int compare=arr*d/100;\n return compare;\n}",
  "int run(void){\n int arr=3600, d=75;\n int compare=d/100*arr;\n return compare;\n}",
  "",
  "struct Phase {int i;};\nint run(void){\n struct Phase a={2388};\n struct Phase *p=&a;\n for(int j=0;j<1;j++)\n p->i=(p->i+12)%2400;\n return p->i;\n}",
];
function stepper() {
  let i = samples.indexOf(s.code),
    l = s.line || 0;
  if (i < 0 || i === 2)
    return note("当前是自由编辑模式，单步仅支持三个预置程序。");
  let v = i === 3 ? (l >= 6 ? 0 : 2388) : l >= 3 ? (i ? 0 : 2700) : 3600;
  return `<pre>行 ${l}　${esc(s.code.split("\n")[l - 1] || "准备执行")}\n${i === 3 ? "p → a.i" : l >= 3 ? "compare" : "arr"} = ${l ? v : "—"}\n${l ? "B0 B1　" + [v & 255, v >> 8].map((x) => x.toString(16).padStart(2, "0")).join(" ") + "\n" + v.toString(2).padStart(16, "0") : ""}</pre>${i === 1 && l >= 3 ? "首次偏差在第 3 行，75 / 100 截断成 0。" : ""}`;
}
Object.assign(actions, {
  sample(i) {
    s.code = samples[i];
    s.line = 0;
    s.compiled = null;
  },
  line() {
    s.line = Math.min(s.code.split("\n").length - 1, (s.line || 0) + 1);
  },
  back() {
    s.line = Math.max(0, (s.line || 0) - 1);
  },
});
function live(k) {
  if (["hz", "duty"].includes(k) && $("#trace")) {
    $("#trace").innerHTML = trace();
    $("#formula").textContent = formula();
    document.querySelectorAll("[data-k=duty]").forEach((x) => {
      if (x !== document.activeElement) x.value = s.duty;
    });
  }
  if ($("#counter")) $("#counter").innerHTML = timerResult();
  if (k === "code") $("#stepper").innerHTML = stepper();
  rotate();
  if ($("#cost")) $("#cost").innerHTML = cost();
  if ($("#meter")) $("#meter").innerHTML = meter();
  if ($("#model")) $("#model").innerHTML = model();
  if ($("#scopeData")) {
    $("#scopeData").innerHTML = readout(findRec(s.current));
    paint();
  }
  if (k === "kind") $("#logbook").innerHTML = logs();
  if ($("#plan")) {
    $("#plan").innerHTML = plan();
    if (k === "route") $("#route").innerHTML = routeView();
    if (k === "search") $("#results").innerHTML = results();
  }
  if ($("#stats")) {
    $("#stats").innerHTML = stats();
    if (k === "chapter") $("#chapter").innerHTML = chapter();
  }
  if (k === "judge" || k === "exam" || k === "examRec") {
    actions.again();
    $("#question").innerHTML = question();
    fieldReset();
  }
  function fieldReset() {
    if ($("[data-k=response]")) $("[data-k=response]").value = "";
  }
  if (k === "music") audioMode();
  if ($("#wrap")) $("#wrap").innerHTML = wrapExample();
  if (k === "duty") s.adjusted = true;
  if ($("#buffer")) $("#buffer").innerHTML = memoryView();
  if (k === "taskCode") $("#judgement").innerHTML = judgeFn();
  // live
}
function mount() {
  rotate();
  paint();
  showBuild();
  renderBoard();
  // mount
}
let drag = false;
function move(e) {
  let svg = $("#plot");
  if (!drag || !svg) return;
  const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    svg.getScreenCTM().inverse(),
  );
  s.duty = Math.max(0, Math.min(100, Math.round((point.x - 60) / 3.2)));
  live("duty");
}
document.addEventListener("pointerdown", (e) => {
  if (e.target.closest("#plot")) {
    drag = true;
    document.activeElement.blur();
    move(e);
  }
});
document.addEventListener("pointermove", move);
document.addEventListener("pointerup", () => {
  if (drag) save();
  drag = false;
});
const download = (file, data, type = "text/plain") => {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};
const table = (heads, rows) =>
  '<div class="scroll"><table><tr>' +
  heads.map((h) => "<th>" + h + "</th>").join("") +
  "</tr>" +
  rows
    .map((r) => "<tr>" + r.map((v) => "<td>" + v + "</td>").join("") + "</tr>")
    .join("") +
  "</table></div>";
const bar = (k, vs) =>
  '<div class="bar">' +
  vs
    .map((v, i) =>
      btn("set:" + k + ":" + i, v, (s[k] || 0) === i ? "chosen" : ""),
    )
    .join("") +
  "</div>";
const pins = {
  PA8: [23.5, 80, "TIM1_CH1 → PA6，A 相主输出"],
  PB13: [11, 80, "TIM1_CH1N → PA7，A 相互补输出"],
  PA6: [44.4, 20, "TIM3_CH1 输入，CH2 间接捕获另一个边沿"],
  PA7: [40.4, 20, "TIM3_CH2 输入，双沿需额外映射；本工程改用 PB0 / CH3"],
  PB0: [36, 20, "TIM3_CH3 输入，CH4 间接捕获另一边沿"],
  PA9: [27.6, 80, "TIM1_CH2，不能再用于 USART1_TX"],
  PA10: [31.8, 80, "TIM1_CH3"],
  PB14: [15, 80, "TIM1_CH2N"],
  PB15: [19.3, 80, "TIM1_CH3N"],
  PA2: [60.6, 20, "USART2_TX → 串口模块 RX"],
  PA3: [56.8, 20, "USART2_RX ← 串口模块 TX"],
  GND: [7.2, 20, "模块共地，接线前断电"],
  SWD: [84, 46, "下载接口，按背面丝印核对 SWDIO、SWCLK、GND 和目标电压"],
  "3V3": [15.6, 20, "3.3 V 电源，严禁并联两个电源"],
};
pins.PB13[2] = "TIM1_CH1N → PB0，A 相互补输出";
const kit = [
  ["必需", "F103C8T6 最小板，8 MHz 晶振、排针已焊", 35],
  ["必需", "SWD 下载器，支持目标 3.3 V", 65],
  ["必需", "USB 转 TTL，3.3 V 逻辑", 20],
  ["必需", "排线、面包板、USB 数据线", 30],
  ["建议", "万用表，先量供电与通断", 60],
  ["可借用", "双通道示波器或逻辑分析仪，核对时基与分辨率", 120],
];
const needs = [
  "板.GND—串.GND",
  "板.GND—下载.GND",
  "板.PA2—串.RX",
  "板.PA3—串.TX",
  "板.SWDIO—下载.IO",
  "板.SWCLK—下载.CLK",
  "板.PA8—板.PA6",
  "板.PB13—板.PB0",
];
const sockets = [
  ...new Set(needs.flatMap((v) => v.split("—"))),
  "串.5V",
  "板.3V3",
  "下载.供电",
  "板.PA9",
];
s.wires ??= needs.slice(1);
s.pin ??= "PA8";
s.budget ??= 400;
s.ohms ??= 330;
s.tilt ??= 28;
s.yaw ??= -16;
s.zoom ??= 90;
function board() {
  return (
    bar("boardTab", ["虚拟接线", "识别引脚", "采购清单", "电路基础"]) +
    [wiring, identify, shopping, electric][s.boardTab || 0]()
  );
}
function wiring() {
  return `<div class="split">${panel("断电布线 · 3.3 V 逻辑", `<div id="benchBox">${bench()}</div><p>选两个端点接线，点击已有连线即可拔下。默认场景少了一根地线。主板由单一 USB 供电，模块只接信号与公共地。</p><div class="cols">${select("from", "起点", sockets)}${select("to", "终点", sockets.slice(1).concat(sockets[0]))}</div>${btn("wire", "添加接线")} ${btn("ground", "补齐地线")} ${btn("wireReset", "复位案例")}<div class="row" style="margin:18px 0">${s.wires.map((v, i) => btn("pull:" + i, esc(v) + " ×")).join("")}</div>${btn("inspect", "检查接线", "primary")}${s.wiring ? note(s.wiring) : ""}`)}${panel("上电前的三次检查", `<p>① 断开供电和下载器，按丝印确认板型与方向。用通断档检查地线。</p><p>② 先单独核对模块 TX 高电平。TTL 指逻辑接口，不能用 RS-232 电压。5 V 供电脚不代表信号为 3.3 V。</p><p>③ PA9 留给定时器。PA8 和 PB13 回接两个独立输入，不能连接输出到输出。</p>${btn("set:boardTab:1", "查看接口位置")}`)}</div>`;
}
function identify() {
  let [x, y, t] = pins[s.pin];
  return panel(
    "Blue Pill · USB 在左，排针朝右",
    `<p>找脚练习　哪一脚是 A 相主输出？选择引脚，比较照片中的标记与说明。</p><div class="row">${Object.keys(
      pins,
    )
      .map((k) => btn("pin:" + k, k, s.pin === k ? "sel" : ""))
      .join(
        "",
      )}</div><div style="max-width:810px;margin:18px auto;position:relative"><img src="board.jpg" alt="Blue Pill 实物，左侧 USB，右侧 SWD"><div style="position:absolute;border:3px solid #ff5b24;width:4%;aspect-ratio:1;border-radius:50%;left:${x}%;top:${y}%;transform:translate(-50%,-50%);box-shadow:0 0 0 2px white"></div></div>${note((s.pin === "PA8" ? "找对了。" : "再找 TIM1_CH1，注意不要选带 N 的互补端。") + " " + s.pin + "　" + t)}
<div class="cols"><div><h3>引脚模型 · 原理示意</h3>${["tilt", "yaw", "zoom"].map((k, i) => input(k, ["俯仰", "旋转", "缩放"][i], i === 2 ? "type=range min=50 max=130" : "type=range min=-65 max=65")).join("")}${check("explode", "分解芯片层")}${check("xray", "透视走线")}</div><div style="perspective:760px;overflow:hidden;background:#162631;border-radius:12px;display:grid;place-items:center"><div id="board3" style="width:76%;position:relative;transform-style:preserve-3d;box-shadow:0 6px #135268"><img alt="板卡层" src="board.jpg"><div id="chip" style="position:absolute;left:40%;top:29%;background:#293034;color:white;border:4px dashed #b4bcc3;width:16%;aspect-ratio:1;display:grid;place-content:center;font:10px monospace;box-shadow:1px 5px #111">F103</div><svg viewBox="0 0 100 41" style="position:absolute;inset:0;width:100%;transform:translateZ(4px)"><path d="M47 20H${x}V${y * 0.41}" stroke="#ff742f" stroke-width="1" fill="none"/><circle cx="${x}" cy="${y * 0.41}" r="2" fill="#ff742f"/></svg></div></div></div>
<small><a href="https://commons.wikimedia.org/wiki/File:Blue_Pill.jpg" target="_blank" rel="noreferrer">照片 Avandalen · Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>，原图上叠加定位圈。照片示例不能证明到货板的版次。</small>`,
  );
}
let boardRenderer;
async function renderBoard() {
  let holder = $("#board3")?.parentElement;
  if (!holder) return;
  if (
    s.quality === "低" ||
    !document.createElement("canvas").getContext("webgl2")
  ) {
    $("#board3").setAttribute("aria-label", "实体结构示意");
    return;
  }
  boardRenderer ??= await import("./board.mjs").then((m) => m.build());
  if (!holder.isConnected) return;
  $("#board3").style.display = "none";
  holder.append(boardRenderer.canvas);
  rotate();
}
function rotate() {
  if (boardRenderer && boardRenderer.canvas.isConnected)
    boardRenderer.draw(s, pins[s.pin]);
  if (!$("#board3")) return;
  $("#board3").style.transform =
    `rotateX(${s.tilt}deg) rotateZ(${s.yaw}deg) scale(${s.zoom / 100})`;
  $("#chip").style.transform =
    `translateZ(${s.explode ? 70 : 5}px) rotateZ(45deg)`;
  $("#board3 img").style.opacity = s.xray ? 0.32 : 1;
}
function shopping() {
  return panel(
    "预算与到货核对",
    `<p>规划额度示例（元），按实际报价编辑。200～400 元可先借学校仪器。最小板便宜但版次多，带板载下载器的教学板可省单独下载器，须重新核对引脚。</p>${input("boardRev", "板型 / 版次 / 购买来源")}${input("budget", "预算", "type=number")}${kit
      .map(([a, b, c], i) => {
        s["fee" + i] ??= c;
        return (
          '<div class="cols">' +
          input("fee" + i, a + " · " + b, "type=number min=0") +
          check("ok" + i, "已核对型号、附件与外观") +
          "</div>"
        );
      })
      .join(
        "",
      )}<div id="cost">${cost()}</div>${btn("buyList", "导出采购核对单")}<p>核对 8 MHz HSE、BOOT0 拉低、SWD 丝印及板上 PC13 灯极性。复用依据 STM32F103x8/xB 数据手册引脚表、RM0008 的 AFIO 与 TIM1/TIM3 章节。实物版本待确认。</p>`,
  );
}
function cost() {
  let a = kit.map((v, i) => s["fee" + i]),
    sum = a.reduce((x, y) => x + y, 0);
  return note(
    "全部 " +
      sum +
      " 元，缺口 " +
      Math.max(0, sum - s.budget) +
      " 元。只买必需项 " +
      a.slice(0, 4).reduce((x, y) => x + y, 0) +
      " 元。",
  );
}
function electric() {
  return panel(
    "从闭合回路开始",
    `<p>电压是两点电势之差。GND 是约定为 0 V 的参考点。电流沿闭合路径流动，电阻限制电流。用水流作比喻时，电压像压差，但导线中的电荷并不会被灯耗尽。</p>${lamp()}${input("ohms", "电阻 (Ω)", "type=range min=0 max=1000 step=10")}<div id="meter">${meter()}</div><p>这里用理想电阻代替灯。断开时电源仍有 3.3 V，电阻两端没有压差。电压表并联，电流表串联，切勿用电流档跨接电源。</p>`,
  );
}
function meter() {
  return note(
    s.ohms
      ? "电阻 " +
          s.ohms +
          " Ω　压降 " +
          (s.on ? 3.3 : 0) +
          " V　I = U / R = " +
          (s.on ? num(3300 / s.ohms) : 0) +
          " mA"
      : "短路风险，虚拟上电已拦截，请增大电阻。",
  );
}
Object.assign(actions, {
  pin(k) {
    s.pin = k;
    s.pinSeen = true;
  },
  wireReset() {
    delete s.positions;
    s.wires = needs.slice(1);
    s.wiring = "";
  },
  ground() {
    if (!s.wires.includes(needs[0])) s.wires.push(needs[0]);
    s.wiring = "";
  },
  pull(i) {
    s.wires.splice(i, 1);
    s.wiring = "";
  },
  wire() {
    let a = s.from || sockets[0],
      b = s.to || sockets[1],
      v = needs.includes(b + "—" + a) ? b + "—" + a : a + "—" + b;
    if (a !== b && !s.wires.includes(v)) s.wires.push(v);
    s.wiring = "";
  },
  inspect() {
    let w = s.wires.join(),
      missing = needs.filter((v) => !s.wires.includes(v));
    s.wiring = /5V/.test(w)
      ? "电平不符，移除 5 V。"
      : /供电|3V3/.test(w)
        ? "供电冲突，只留 USB 供电。"
        : s.wires.some((v) => !needs.includes(v))
          ? "复用冲突或不支持的接线，检查信号方向。"
          : missing.length
            ? (missing.some((v) => v.includes("GND"))
                ? "缺公共地"
                : "缺少信号") +
              "。请补齐 " +
              missing.join("、")
            : "虚拟检查通过。PA8 → PA6，PB13 → PB0。实际接线仍需断电复核。";
  },
  buyList() {
    download(
      "采购.txt",
      [
        s.boardRev,
        ...kit.map(([a, b], i) =>
          [a, b, s["fee" + i], s["ok" + i] ? "已核对" : "待核对"].join(" "),
        ),
        $("#cost").innerText,
      ].join("\n"),
    );
    return false;
  },
});

import { series, dft, encode, decode, analyze, delta, slots } from "./math.mjs";
for (let [k, v] of Object.entries({
  angle: 0,
  m: 0.8,
  fc: "10",
  dead: 2,
  udc: 1,
  records: [],
  harm: 0.25,
  phase: 0,
  zoomT: "100",
  cursor: 0,
  pan: 0,
  kind: "全部",
  experiment: "自定义",
  inject: "正常",
  cursorB: 10,
}))
  s[k] ??= v;
const params = () =>
  `<div class="cols">${select("fc", "载波 (kHz)", ["8", "10", "12"])}${input("m", "调制比 m", "type=number min=0 max=1 step=.01")}${input("dead", "死区 (μs)", "type=number min=2 max=5 step=.1")}${input("angle", "相角 (°)", "type=range min=0 max=360")}</div>`;
const linePlot = (sets, scale = 1) =>
  `<svg viewBox="0 0 640 215" width="100%" aria-label="周期图"><path d="M20 105H620 M20 15V195 M170 15V195 M320 15V195 M470 15V195 M620 15V195" stroke="#51636c" stroke-dasharray="3 4"/>${sets.map((x, k) => `<polyline points="${x.map((v, j) => num(20 + (j * 600) / (x.length - 1)) + "," + num(105 - (v * 85) / scale)).join(" ")}" fill="none" stroke="${colors[k]}" stroke-width="2.6" stroke-dasharray="${["none", "10 4", "3 5"][k]}"/>`).join("")}<text x="20" y="212" fill="white">0 ms</text><text x="295" y="212" fill="white">10 ms</text><text x="572" y="212" fill="white">20 ms</text></svg>`;
const colors = ["#62ebbe", "#ffc26c", "#90bcff"];
s.carrier ??= 0;
s.countSamples ??= 200;
function bridge() {
  const x = s.m * Math.sin((s.angle * Math.PI) / 180),
    a = +(x > s.carrier),
    b = +(-x > s.carrier);
  return note(
    "载波瞬时值 " +
      s.carrier +
      "，两侧参考 " +
      num(x) +
      " 和 " +
      num(-x) +
      "。参考高于载波则输出 1，得到 " +
      a +
      b +
      " → " +
      ["−1", "0", "+1"][a - b + 1] +
      "。这是理想桥臂状态差。",
  );
}
function sim() {
  return (
    bar("model", ["单位圆与三相", "查表与死区", "频谱练习"]) +
    `<div class="split"><div id="model">${model()}</div>${panel("实验输入", (s.model === 2 ? input("countSamples", "采样点数", "type=number min=1 max=200") + input("harm", "三次谐波幅值", "type=range min=0 max=1 step=.05") + input("phase", "三次谐波相位 (°)", "type=range min=0 max=360") : params() + (s.model ? "" : input("carrier", "比较载波", "type=range min=-1 max=1 step=.01")) + input("udc", "假设母线 Udc (V)", "type=number min=0 step=.1") + input("sampleNo", "载波序号", "type=number min=0") + select("inject", "故障注入", ["正常", "交换 B/C", "过捕获", "丢帧", "半周期更新"])) + note("只演示 3.3 V 逻辑。母线电压是数学假设。引脚采集不等于负载电压。") + btn("open:records", "进入研究档案", "primary"))}</div>`
  );
}
function model() {
  try {
    if (s.model === 2) {
      if (s.countSamples !== 200)
        return panel(
          "先确认时间窗",
          note(
            "当前 " +
              s.countSamples +
              " 点。固定 10 kHz 采样，取 200 点才是本练习的一整轮。非整周期截断会把能量分散到附近频点，缺样也不可当零填充。请改回 200。",
          ),
        );
      let a = Array.from(
        { length: 200 },
        (_, i) =>
          Math.sin((Math.PI * i) / 100) +
          s.harm *
            Math.sin((3 * Math.PI * i) / 100 + (s.phase * Math.PI) / 180) +
          0.1 * Math.sin((5 * Math.PI * i) / 100),
      );
      return panel(
        "把波形拆成三个音高",
        `<p>每秒采样 10 000 次，用 200 点装下 20 ms。把每个采样值分别乘以参考正弦和余弦，同频项累加，其他整周期项相互抵消。</p><article class="scope">${linePlot([a], 2.1)}${[1, 3, 5].map((k) => `<p>${50 * k} Hz　峰值 ${num(dft(a, k, 200))}　有效值 ${num(dft(a, k, 200) / Math.SQRT2)}</p><progress value="${dft(a, k, 200)}" max="1"></progress>`).join("")}</article><p>Xₖ = Σ xⱼ exp(−i2πkj/N)，正频率峰值 2|Xₖ|/N（直流和奈奎斯特点除外）。非整周期会泄漏，缺样不能直接代零。</p><details><summary>手算四个点 [0, 1, 0, −1]</summary>k = 1 的权重为 1, −i, −1, i。乘积和为 −2i，峰值 2 × 2 / 4 = ${dft([0, 1, 0, -1], 1, 4)}。单一正弦有效值为峰值除以 √2。</details>`,
      );
    }
    let b = batch(),
      a = (s.angle * Math.PI) / 180,
      sa = Math.sin(a),
      sines = [0, -2, 2].map((j) => Math.sin(a + (j * Math.PI) / 3)),
      r = b.rows[s.sampleNo || 0];
    if (s.model === 1)
      return panel(
        "每次走几个表项？",
        `<p>网页用正弦值直接舍入，误差不超过半拍。固件有两次量化，先把正弦乘 10000 取整，再计算比较值。8、10、12 kHz 和四档调制比下，固件函数与理想值的差小于 0.61 拍。这不包含硬件误差。</p><p>50 Hz 的一轮是 20 ms。每轮 N = ${b.f * 1000} ÷ 50 = ${b.f * 20} 个载波。2400 ÷ N = ${b.step}。加到表尾时用 % 2400 取余。</p>${r ? `<pre>序号 ${r.i}　表项 ${r.idx.join(" / ")}\n本周期 CCR　${r.cc.join(" / ")}\n写入下一周期　${r.next.join(" / ")}\nARR ${b.arr}　计数量化 ≤ 0.5 tick</pre>` : "序号越界或缺失"}${note(s.inject === "正常" ? "A/B/C 起点 0、1600、800。先预装载，再同时生效。" : esc(s.inject) + " · 请检查相序、序号、质量标志及每周期更新次数。")}
<h3>死区 · 先关后开</h3><p>每次换向先关闭旧输出，等一小段时间再打开另一侧，防止同时导通。tDTS = 1 / 72 MHz，CKD = 0。编码最高位为 0 时直接计数。前缀 10、110、111 时，分别将低位数值加 64、32、32 后乘 2、8、16。</p>${table(
          ["目标 μs", "DTG", "时钟数", "偏差 μs"],
          [2, 3, 4, 5].map((v) => [
            v,
            hex(v),
            decode(encode(v)),
            num(decode(encode(v)) / 72 - v, 5),
          ]),
        )}${note("当前 " + hex(b.dt) + " · 最窄理想脉冲 " + num(b.width) + " μs · " + b.risk)}<p>死区占比 ${num(((b.delay / 72) * b.f) / 10)}%。相等只是临界，先排除覆盖和丢帧，再缩短死区复测相同表项。</p>${btn("sequence", "导出整周期")}</p>`,
      );
    return panel(
      "旋转一圈，就是一个基波周期",
      `<article class="scope"><div class="row"><svg viewBox="-110 -110 220 220" width="170"><circle r="86" fill="none" stroke="#627682"/><path d="M-100 0H100M0 -100V100" stroke="#627682"/>${sines.map((v, i) => `<path d="M0 0L${86 * Math.cos(a - (i * 2 * Math.PI) / 3)} ${-86 * v}" stroke="${colors[i]}" stroke-width="3"/><circle cx="${86 * Math.cos(a - (i * 2 * Math.PI) / 3)}" cy="${-86 * v}" r="5" fill="${colors[i]}"/>`).join("")}</svg><div>θ = ${s.angle}°${sines.map((v, i) => `<div style="color:${colors[i]}">${["A ━", "B ┄", "C ⋯"][i]}　D = ${num(50 * (1 + s.m * v))}%</div>`).join("")}</div></div>${linePlot([0, 1, 2].map((k) => Array.from({ length: 181 }, (_, i) => s.m * Math.sin((i * Math.PI) / 90 - (k * 2 * Math.PI) / 3))))}</article>
<p>圆上一点的纵坐标就是 sin θ。先把它乘以调制比 m，再加 1、除以 2，把 −1 到 1 移到 0 到 1。</p>${note("D = (1 + m sin θ) / 2 = (1 + " + s.m + " × " + num(sa) + ") / 2 = " + num((1 + s.m * sa) / 2))}
${bridge()}<p>单相全桥单极性调制用相反的正弦参考与同一三角载波比较。两侧状态相减，10 得 +1，00 和 11 得 0，01 得 −1。换成三相时参考彼此相差 120°。</p>
<p>相对中点减去直流偏置，理想相峰值 mUdc/2 = ${num((s.m * s.udc) / 2)} V。A − B 用正弦差公式得到 2 sin 60° 倍，即 √3 mUdc/2 = ${num((Math.sqrt(3) * s.m * s.udc) / 2)} V。</p>`,
    );
  } catch (e) {
    return note(esc(e.message));
  }
}
const hex = (v) => "0x" + encode(v).toString(16).toUpperCase();
function batch() {
  let b = series(+s.fc, s.m, s.dead);
  if (s.inject === "丢帧") b.rows.splice(5, 1);
  if (s.inject === "过捕获") b.rows[5].flag = 1;
  if (s.inject === "半周期更新") b.rows[0].flag = 2;
  if (s.inject === "交换 B/C")
    for (let r of b.rows) {
      for (let k of ["cc", "idx", "edges", "next"])
        [r[k][1], r[k][2]] = [r[k][2], r[k][1]];
      r.flag = 4;
    }
  return b;
}
function research() {
  return (
    bar("researchTab", ["实验记录", "条件矩阵", "示波器", "设备接入"]) +
    [records, matrix, replay, devicePanel][s.researchTab || 0]()
  );
}
function records() {
  return `<div class="split">${panel("实验日志 · 先预测，再验证", `<p>默认使用三相仿真页的参数。每次保存都会生成独立编号和一份只读原始序列。</p>${params()}${input("question", "研究问题")}${area("predict", "实验预测", "改变哪一个变量？预计出现什么变化？")}${s.parent ? note("复测 " + esc(s.parent) + " · 表项 " + esc(s.retestIndex) + btn("cancelRetest", "取消复测")) : ""}${select("inject", "故障注入", ["正常", "过捕获", "丢帧", "交换 B/C", "半周期更新"])}<div class="row">${btn("record", "记录仿真", "primary")}${btn("manual", "记录人工观察")}${btn("theory", "保存理论推导")}${btn("set:researchTab:3", "接入实板")}</div>${note("仿真和实测分栏，实测待验证。人工观察请先填下方内容。")}${area("observation", "人工观察与单位")}<label>导入 V1 帧文件<input type=file aria-label="导入 V1 帧文件" id="batchFile"></label><small>完整 V1 文本作为示例，坏帧保留原文并标为异常。外部文件不能计为实测。</small>`)}
${panel("原始记录", select("kind", "来源筛选", ["全部", "理论", "仿真", "实测", "示例", "人工", "异常"]) + (s.records.some((r) => r.b) ? btn("latest", "重放最新") : "") + `<div id="logbook">${logs()}</div>`)}</div>`;
}
const logs = () =>
  s.records
    .filter((r) => s.kind === "全部" || s.kind === r.source)
    .reverse()
    .map(
      (r) =>
        `<h3>${esc(r.id)} · ${esc(r.source)}</h3><small>${esc(r.at)}　${esc(r.parent)}　${esc(r.reason || (r.source === "实测" && !qualifies(r, "实测") ? "待核查，不能计入实测结论" : ""))}</small><p>${esc(r.predict)}　${esc(r.raw)}</p>${r.b ? btn("replay:" + r.id, "重放 " + r.id) : ""} ${btn("raw:" + r.id, "原始 JSON")}${area("analysis" + r.id, "分析与局限 " + r.id)}`,
    )
    .join("") || "<p>这一来源还没有记录。</p>";
function matrix() {
  return panel(
    "三组对照实验",
    `<p>11 个条件位，9 种组合。相同编号只算一次。先选条件，再填写预测。仿真峰值由模型比较值推算，V1 上报值未证实生效，不代表实测电压。</p>${table(
      ["组别", "kHz", "m", "μs", "理论最窄 μs", "仿真编号", "实测编号", "操作"],
      slots.map(([f, m, d], i) => {
        let hit = (src) =>
          s.records
            .filter(
              (r) =>
                r.source === src &&
                r.b?.f === f &&
                r.b.m === m &&
                r.b.dt === d &&
                qualifies(r, src),
            )
            .map((r) => esc(r.id))
            .join(" ") || "待验证";
        return [
          i < 4 ? "调制比" : i < 8 ? "死区" : "载波",
          f,
          m,
          d,
          num((500 * (1 - m)) / f),
          hit("仿真"),
          hit("实测"),
          btn("preset:" + i, "选取 " + (i + 1)),
        ];
      }),
    )}<p>缺脉冲、过捕获和缺样记录需要单独核查，不能直接计为有效实测。可在实验记录自选其他参数。</p>${btn("excel", "导出 Excel")} ${btn("report", "导出实验报告")}`,
  );
}
const findRec = (id) => s.records.find((x) => x.id === id);
function replay() {
  let r = findRec(s.current);
  return r?.b
    ? panel(
        esc(r.id + " · " + r.source + " · " + r.inject),
        `<div id="scopeData">${readout(r)}</div><div class="cols">${input("cursor", "载波定位", "type=range min=0 max=" + (r.b.rows.length - 1))}${select("zoomT", "时窗 (μs)", ["20000", "1000", "100", "10", "1"])}${input("pan", "游标 A (μs)", "type=number step=.1")}${input("cursorB", "游标 B (μs)", "type=number step=.1")}</div>${btn("mark", "保存游标")} ${btn("png", "保存高清波形")} ${btn("attach", "附上当前波形")}${s.figures?.[r.id] ? '<details><summary>已关联的波形图</summary><img src="' + esc(s.figures[r.id]) + '" alt="已关联的波形图"></details>' : ""} ${btn("csv", "导出 CSV")} ${btn("retest", "缩短死区复测")}${area("analysis" + r.id, "结论与误差来源")}`,
      )
    : note("从实验记录选择一条带波形的记录重放。");
}
function readout(r) {
  let b = r.b,
    a = analyze(b),
    v = b.rows[s.cursor] || b.rows[0],
    ed = v.edges[0],
    good = ed.every((x) => x != null) && !v.flag;
  return `<article class="scope"><canvas id="scopePlot" width="1800" height="620" style="width:100%"></canvas>序号 ${v.i}　表项 ${v.idx.join(" / ")}　CCR ${v.cc.join(" / ")}　Δt ${num(Math.abs(s.cursorB - s.pan))} μs</article>
<p>载波 ${b.f} kHz　m = ${b.m}　设定死区 ${b.dt} μs。边沿时基 72 MHz。${good ? "N↓ → P↑ " + num((ed[1] - ed[0]) / 72) + " μs，P↓ → N↑ " + num((ed[3] - ed[2]) / 72) + " μs，主脉宽 " + num((ed[2] - ed[1]) / 72) + " μs。" : "存在异常或边沿不足，原因未定。"}</p>
${note(
  "时序质量 " +
    a.quality +
    " · " +
    b.risk +
    " · 异常序号 " +
    (a.problem.join(", ") ||
      b.rows
        .filter((x) => x.flag)
        .map((x) => x.i)
        .join(", ") ||
      "请核对帧连续性"),
)}
<p>${a.minimum === null ? "不可报告整周期最小值，请排除过捕获、丢帧及不完整边沿。" : "主端最短有效宽度 " + num(a.minimum, 5) + " μs，双向死区范围 " + num(a.minDead, 5) + "～" + num(a.maxDead, 5) + " μs。" + btn("set:cursor:" + a.minimumIndex, "定位最短脉冲")}</p><p>${r.source === "实测" ? "V1 比较值由固件推算，无法证明实际生效，以下峰值仅供对照。" : ""}AB = (CCR_A − CCR_B) / ARR　50 Hz 单边归一化峰值 ${a.peak == null ? "缺样或标志异常，禁止计算" : num(a.peak, 6)}。理论 √3 m/2 = ${num(a.ideal, 6)}。相对偏差以理论值为分母，${a.error == null ? "不可计算" : num(a.error, 4) + "%"}。</p>`;
}
function paint() {
  let canvas = $("#scopePlot");
  if (!canvas) return;
  let rec = findRec(s.current),
    b = rec.b,
    ctx = canvas.getContext("2d"),
    t = 1000 / b.f,
    win = +s.zoomT,
    v = b.rows[s.cursor] || b.rows[0],
    start = Math.min(
      20000 - win,
      Math.max(0, v.i * t + s.pan - (win < t ? win * 0.2 : 0)),
    ),
    X = (u) => 130 + ((u - start) * 1620) / win;
  ctx.fillStyle = "#15232c";
  ctx.fillRect(0, 0, 1800, 620);
  ctx.font = "28px Consolas";
  ctx.fillStyle = "white";
  ctx.fillText(
    rec.id +
      "  " +
      rec.source +
      "    " +
      num(start) +
      " → " +
      num(start + win) +
      " μs    " +
      win / 10 +
      " μs/div",
    25,
    38,
  );
  for (let i = 0; i <= 10; i++) {
    ctx.fillStyle = "#34444b";
    ctx.fillRect(130 + i * 162, 60, 2, 520);
  }
  let count = v.edges.length;
  for (let k = 0; k < count; k++)
    for (let j = 0; j < 2; j++) {
      let y = 65 + (k * 2 + j) * 85;
      ctx.strokeStyle = ctx.fillStyle = colors[k];
      ctx.fillText("ABC"[k] + (j ? "N" : ""), 30, y + 39);
      ctx.save();
      ctx.beginPath();
      ctx.rect(130, 60, 1620, 520);
      ctx.clip();
      ctx.beginPath();
      ctx.setLineDash([[], [18, 6], [5, 4]][k]);
      ctx.lineWidth = 4;
      for (let [index, row] of b.rows.entries()) {
        let z = row.i * t;
        if (z + t < start || z > start + win) continue;
        let e = row.edges[k];
        if (row.flag || e.includes(null)) {
          ctx.fillStyle = "#8c4739";
          ctx.fillRect(X(z), y, X(t) - X(0), 56);
          continue;
        }
        let level = j ? y : y + 54,
          op = j ? y + 54 : y;
        const prev = b.rows[(index + b.rows.length - 1) % b.rows.length];
        const carry = prev.edges[k][3] - 2 * b.arr;
        if (
          j &&
          carry > 0 &&
          !prev.flag &&
          (prev.i + 1) % (20 * b.f) === row.i
        ) {
          ctx.moveTo(X(z), op);
          ctx.lineTo(X(z + carry / 72), op);
          ctx.lineTo(X(z + carry / 72), level);
        } else ctx.moveTo(X(z), level);
        for (let n of j ? [0, 3] : [1, 2]) {
          if (e[n] > 2 * b.arr) break;
          let x = X(z + e[n] / 72);
          ctx.lineTo(x, level);
          ctx.lineTo(x, op);
          [op, level] = [level, op];
        }
        ctx.lineTo(X(z + t), level);
      }
      ctx.stroke();
      ctx.restore();
    }
  for (let u of [s.pan, s.cursorB]) {
    ctx.fillStyle = "#ff8758";
    let x = X(v.i * t + u);
    if (x >= 130 && x <= 1750) ctx.fillRect(x, 57, 3, 526);
  }
  ctx.fillStyle = "white";
  ctx.fillText(
    "A ━  B ┄  C ⋯   N = 互补端    红色区或空白 = 数据不足",
    26,
    610,
  );
}

function record(source, b, raw = "") {
  return append(s, { source, b, raw });
}
const rowsOut = (b) => [
  [
    "n",
    "idxA",
    "idxB",
    "idxC",
    "CCR_A",
    "CCR_B",
    "CCR_C",
    "Nfall_tick",
    "Prise_tick",
    "Pfall_tick",
    "Nrise_tick",
    "flag",
  ],
  ...b.rows.map((r) => [r.i, ...r.idx, ...r.cc, ...r.edges[0], r.flag]),
];
const csv = (b) =>
  download(
    "sequence.csv",
    "\ufeff" +
      rowsOut(b)
        .map((r) => r.join(","))
        .join("\r\n"),
  );
Object.assign(actions, {
  record() {
    if (!s.predict?.trim()) return (toast("请先写预测"), false);
    try {
      record("仿真", batch());
    } catch (e) {
      return (toast(e.message), false);
    }
  },
  manual() {
    if (!s.observation || !s.predict)
      return (toast("请填写预测和人工观察"), false);
    record("人工", null, s.observation);
  },
  replay(id) {
    s.current = id;
    s.researchTab = 2;
    Object.assign(
      s,
      s.marks[id] || { cursor: 0, pan: 0, cursorB: 10, zoomT: "100" },
    );
  },
  preset(i) {
    let [f, m, d] = slots[i];
    Object.assign(s, {
      fc: String(f),
      m,
      dead: d,
      researchTab: 0,
      inject: "正常",
    });
  },
  raw(id) {
    download(id + ".json", JSON.stringify(findRec(id)));
    return false;
  },
  sequence() {
    try {
      csv(batch());
    } catch (e) {
      toast(e.message);
    }
    return false;
  },
  csv() {
    csv(findRec(s.current).b);
    return false;
  },
  png() {
    let a = document.createElement("a");
    a.href = $("#scopePlot").toDataURL();
    a.download = s.current + ".png";
    a.click();
    return false;
  },
  cancelRetest() {
    s.parent = "";
    delete s.retestIndex;
  },
  retest() {
    try {
      Object.assign(s, planRetest(findRec(s.current), s.cursor));
    } catch (e) {
      toast(e.message);
      return false;
    }
  },
  excel() {
    let book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      book,
      XLSX.utils.aoa_to_sheet([
        ["编号", "来源", "时间", "预测", "结论"],
        ...s.records.map((r) => [
          r.id,
          r.source,
          r.at,
          r.predict,
          s["analysis" + r.id],
        ]),
      ]),
      "记录",
    );
    for (let r of s.records)
      if (r.b)
        XLSX.utils.book_append_sheet(
          book,
          XLSX.utils.aoa_to_sheet(rowsOut(r.b)),
          r.id,
        );
    XLSX.writeFile(book, "实验.xlsx");
    return false;
  },
  report() {
    download(
      "实验报告.md",
      s.records
        .map(
          (r) =>
            "## " +
            r.id +
            " " +
            r.source +
            " " +
            r.at +
            "\n\n" +
            r.predict +
            "\n\n" +
            (r.b ? JSON.stringify(analyze(r.b)) : r.raw) +
            "\n\n" +
            (s["analysis" + r.id] || "结论待填写"),
        )
        .join("\n\n"),
    );
    return false;
  },
});

import { parse } from "./serial.mjs";
let confirmation = null,
  exampleRaw,
  port,
  deviceState = "未连接",
  serialData = "",
  busy = false;
function devicePanel() {
  if (paired) return note("真机操作只在电脑本机开放。");
  return panel(
    "实板待验证 · USART2 / 115200 / 8N1",
    `<p>仅接 3.3 V 逻辑。断电后核对 PA8 → PA6、PB13 → PB0、公共地以及 PA2 → RX、PA3 ← TX。使用工程 16～18，先连接并读回配置。</p>
<div class="row">${btn("connect", "选择串口")}${btn("disconnect", "断开")}${btn("example", "载入示例批次")}${exampleRaw ? btn("keepExample", "保存示例记录") : ""}</div>${note(esc(deviceState))}${select(
      "setting",
      "目标组合 · kHz / m / μs",
      slots.map((a, i) => String.fromCharCode(i + 97) + "　" + a.join(" / ")),
    )}${btn("config", "确认调参")}${input("boardRev", "板型 / 版次 / 购买来源")}${input("equipment", "仪器、时间基准与预登记允差")}${area("predict", "实验预测")}${btn("capture", "采集整周期", "primary")}<pre style="max-height:300px">${esc(serialData || "等待原始帧")}</pre>${btn("saveframe", "保存原始帧")}<p>实测只采 A、AN。仅在相邻 AN 下降沿的间隔与同源时钟推算值逐拍一致时通过连续性检查，任何偏差先记未定。TIM3 计数器按 65536 回绕，按相邻边沿差复原，横轴首个边沿以比较值定位，绝对相位需仪器核对。异常批次不能用于定论。</p>${area("unplug", "断开串口后的独立仪器观察")}${area("restart", "重新上电后的独立仪器观察")}`,
  );
}
async function exchange(cmd, end) {
  if (!port?.readable || busy) throw Error("请检查连接或等待上次请求结束");
  busy = true;
  let reader = port.readable.getReader(),
    writer = port.writable.getWriter(),
    timer = setTimeout(() => reader.cancel().catch(() => {}), 4500);
  try {
    serialData = "";
    await writer.write(new TextEncoder().encode(cmd));
    while (serialData.length < 80000) {
      let { done, value } = await reader.read();
      if (done) break;
      serialData += new TextDecoder().decode(value);
      if (end.test(serialData)) return serialData.trim();
      if (serialData.includes("ERR")) break;
    }
    throw Error("超时、断开或拒绝，配置未确认");
  } finally {
    clearTimeout(timer);
    reader.releaseLock();
    writer.releaseLock();
    busy = false;
  }
}
const guard = (fn) => async () => {
  try {
    await fn();
  } catch (e) {
    deviceState = "未确认 · " + e.message;
  }
};
Object.assign(actions, {
  connect: guard(async () => {
    if (!navigator.serial) throw Error("请用电脑 Chrome 或 Edge 打开本机应用");
    if (port?.readable) throw Error("请先断开旧连接");
    confirmation = null;
    port = await navigator.serial.requestPort();
    await port.open({ baudRate: 115200 });
    deviceState = "读回 " + (await exchange("?", /^V1,.*\n/));
  }),
  disconnect: guard(async () => {
    confirmation = null;
    await port?.close();
    port = null;
    deviceState = "已断开，请用独立仪器确认板端运行";
  }),
  config: guard(async () => {
    confirmation = null;
    let c = (s.setting || "a")[0],
      target = slots[c.charCodeAt(0) - 97];
    if (!target || !confirm("确认修改真板为 " + target.join(" / ") + " ？")) {
      deviceState = "已取消，未下发";
      return;
    }
    let ack = await exchange(c, /^V1,.*\n/),
      read = await exchange("?", /^V1,.*\n/);
    confirmation = confirmedConfig(target, ack, read);
    deviceState = confirmation ? "读回一致 " + read : "回读不一致，未确认";
  }),
  capture: guard(async () => {
    if (
      !confirmation ||
      JSON.stringify(confirmation.target) !==
        JSON.stringify(slots[(s.setting || "a").charCodeAt(0) - 97])
    )
      throw Error("先确认调参并核对回读");
    if (!s.predict?.trim() || !s.boardRev?.trim() || !s.equipment?.trim())
      throw Error("先填板型、仪器与预测");
    if (!port?.readable || busy) throw Error("请检查连接或等待上次请求结束");
    const approved = confirmation;
    let input;
    try {
      const raw = await exchange("!", /END,\d+\n/);
      input = receive(raw, approved);
    } catch (error) {
      confirmation = null;
      if (!serialData) throw error;
      input = {
        source: "异常",
        raw: serialData,
        reason: error.message,
        inject: "串口中断",
      };
    }
    const item = append(s, input);
    if (item.source === "异常") confirmation = null;
    deviceState =
      "已存档 " +
      item.id +
      " · " +
      (qualifies(item, "实测")
        ? "时序完整，待独立仪器复核"
        : item.reason || "异常，待核查");
  }),
  example() {
    let b = series(10, 0.8, 2);
    serialData = [
      "V1,10,8,2,18",
      "BEGIN,1,200",
      ...b.rows.map((r) =>
        [
          r.i,
          r.idx[0],
          ...r.cc,
          ...r.edges[0].map((t) => (t + r.i * 7200) % 65536),
          0,
        ].join(","),
      ),
      "END,1",
    ].join("\n");
    exampleRaw = serialData;
    deviceState =
      "示例 · 回放 " + parse(serialData).rows.length + " 帧，未操作设备";
  },
  saveframe() {
    download("原始帧.txt", serialData);
    return false;
  },
});
const courses = [
  [
    "点灯",
    "PC13 是可由程序控制的数字引脚。先给 GPIOC 打开时钟，再把引脚设成推挽输出。板载灯若接向电源，输出低才亮。",
    "试把 LED(1) 改为 LED(0)，解释为什么灯灭。",
    "核对 PC13 极性，若不亮先测 3.3 V，再查 BOOT0。",
  ],
  [
    "闪烁",
    "循环在两次翻转之间消耗时间。翻转两次才是一次完整明暗循环，忙等待会阻塞其他工作。",
    "把 BLINK 减半，记录十次周期的平均值。",
    "改变优化级别可能改变空循环时长，改用定时中断复测。",
  ],
  [
    "串口",
    "TX 负责发送，RX 负责接收，必须交叉连接并共地。115200 8N1 表示每秒 115200 位，8 数据位、无校验、1 停止位。",
    "在终端找两行 ms，算出差值。",
    "乱码先查波特率，空白再查 COM 占用、驱动与交叉线。",
  ],
  [
    "定时中断",
    "SysTick 每经过 72000 个内核时钟请求一次中断，CPU 暂停主循环执行 tick，再回到原处。volatile 提醒编译器反复读取共享变量。",
    "用 72 MHz 计算一次中断的毫秒数。",
    "在 tick 设置断点确认 ms 递增。暂停调试会改变时间证据。",
  ],
  [
    "固定 PWM",
    "单向计数从 0 走到 ARR，包括末尾这个数。10 kHz 时取 7199，比较值 3600 得 50%。",
    "算出高电平时间，拿 PA8 对照。",
    "频率不符时查 APB 分频，主输出还需要 BDTR.MOE。",
  ],
  [
    "可调 PWM",
    "保持 7200 个计数一轮，把 DUTY 转成 CCR。比例改变，高电平宽度改变。",
    "换 25%、63%、75%，比较周期是否稳定。",
    "先乘后除，检查分母和截断。",
  ],
  [
    "中心对齐",
    "计数器上数再下数，共 2 × ARR 步。双斜坡让脉冲中心保持对称。",
    "对照 3600 与 7200 的频率，解释 RCR = 1。",
    "看更新次数，避免把两个端点当两轮。",
  ],
  [
    "正弦表",
    "用 2400 个有符号整数近似一圈正弦，放大 10000 倍避免浮点运算。串口显示值加了 10000。",
    "检查 0、600、1200、1800 四个表项和符号。",
    "若出现跳变先检查索引越界及有符号运算。",
  ],
  [
    "单路 SPWM",
    "每个载波周期取一个正弦值，映射到占空比，再把比较值写入预装载寄存器。",
    "验证 2388 加 12 后回到 0，整圈应为 20 ms。",
    "分开读当前值和下次值，检查更新晚一拍。",
  ],
  [
    "三相",
    "B 相滞后 120° 等效于前进 240°，对应 1600 项。C 相前进 120° 对应 800 项。",
    "对调 B/C，观察相序和 AB 峰值是否都改变。",
    "逐行查三个表项是否同一时刻推进。",
  ],
  [
    "互补",
    "高级定时器可把一路比较结果送到主端和反向端。此阶段没有死区，仅限空载逻辑。",
    "按 PA8/9/10 与 PB13/14/15 分别核对三对端口。",
    "看到不互补先查极性和 CCxNE，严禁连接功率桥。",
  ],
  [
    "死区",
    "同一桥臂先关后开。72 MHz 下 2 μs 对应 144 拍，编码不是十进制 144，使用第二段的 0x88。",
    "对照四段编码表求 5 μs 的值。",
    "核对 CKD，不能把 PSC 当作死区分频。",
  ],
  [
    "输入捕获",
    "TIM3 遇到边沿就把计数值锁进 CCR。PA6 同时喂给通道 1、2，PB0 喂给 3、4，各用相反极性。",
    "断电回接，查 store 中同一周期的四次锁存。",
    "若 CCxOF 置位，先降低事件压力再复测。",
  ],
  [
    "死区测量",
    "用对侧上升时间减本侧下降时间。16 位计数器回绕时，差值对 65536 取余。",
    "用 65530 → 4 算出 10 拍，换成微秒。",
    "双向分别测，先登记仪器分辨率和时钟误差。",
  ],
  [
    "缓冲上传",
    "串口速度远低于边沿产生速度。先连续记录一轮再上传，最大 240 × 18 = 4320 字节帧缓冲。",
    "用 115200 ÷ 10 推算每秒字节数，测一批实际时间。",
    "核对 BEGIN、END、序号及标志，缺帧保留原始值。",
  ],
  [
    "上位机",
    "电脑程序通过 USART2 请求状态、参数和采集。问号读取，a 到 k 对应 11 个条件位，叹号采一轮。",
    "先用示例验证解析，接板后读回再改参。",
    "超时不要继续写，重连先查询状态。",
  ],
  [
    "对照实验",
    "固定其余条件，只改变调制比、死区或载波中的一项。重复条件可以复用，但不可当独立重复。",
    "填写 11 个条件，导出矩阵并标出不能支持结论的记录。",
    "区分理论、实测时序和比较值推算的峰值。",
  ],
  [
    "独立联调",
    "上位机只用于调参与取数。断开串口后定时器继续运行，断电重启后按固件默认参数开始。",
    "先断开通信，再独立断电上电。两次都用外部仪器观察。",
    "重连先发问号，记录重启前后的默认值差异。",
  ],
];
s.stage ??= 0;
s.mode ??= 0;
function course() {
  let i = s.stage,
    [name, why, task, fix] = courses[i],
    base = "p" + (i + 1) + "-" + s.mode;
  return `<div class="split"><div>${panel(
    "工程 " + (i + 1) + " · " + name,
    bar("mode", ["教学", "练习", "挑战", "参考"]) +
      `<p>${why}</p>${note(["先理解现象，再逐行读对应寄存器。", "动手改变一个参数，保留编译前后结果。", "遮住答案，独立完成下列任务并解释误差。", "核对下面的配置，再查看完整源码。"][s.mode] + task)}
<p>${i < 2 ? "观察板载灯" : i < 4 ? "PA2 → USB 串口 RX，GND 共地" : i < 12 ? "PA8 → 仪器输入，同地，空载逻辑" : "断电回接 PA8 → PA6，PB13 → PB0，USART2 与下载器共地"}。HSE 8 MHz × 9 → 72 MHz。</p>
${s.mode === 2 ? "" : `<pre id="snippet">${base}.c</pre><details><summary>排查与复测</summary>${fix}</details>`}
${lessonCheck(i)}${area("lab" + i, "我的操作、预测和结果")}<div id="build"></div>${btn("open:" + (i < 4 ? "wiring" : i < 7 ? "timer" : i < 12 ? "lookup" : "device"), "进入对应实验")} ${btn("setup", "首次烧录向导")}`,
  )}
${panel("本地工程目录", `<p>firmware / ${base}.c 选择阶段和常量。lab.c 是共享的裸机程序，lut.h 是正弦表，f103.ld 规定代码和内存的位置。各版本共用运行逻辑。实板待验证。</p><details><summary>查看 STM32 完整程序</summary><pre id="source"></pre></details>`)}</div>${panel("18 项工程", courses.map(([t], j) => btn("set:stage:" + j, String(j + 1).padStart(2, "0") + " " + t, "wide " + (i === j ? "sel" : ""))).join(""))}</div>`;
}
async function showBuild() {
  if (!$("#build")) return;
  let data = await api("firmware/" + (s.stage + 1) + "/" + s.mode);
  if (!$("#build")) return;
  $("#build").innerHTML = note(
    "Clang 18 · ARM Cortex-M3 " +
      (s.stage >= 4 ? "· TIM1 " : "") +
      "· 已编译 " +
      data.size +
      " B · 真板待验证",
  );
  if ($("#snippet")) $("#snippet").textContent = data.config;
  $("#source").textContent = data.src;
}
actions.setup = () =>
  modal(
    "<h2>Windows 首次烧录</h2><ol><li>从 ST 官网安装 STM32CubeProgrammer 与 ST-LINK USB 驱动。在设备管理器检查识别结果。</li><li>编译把 C 转成目标文件，链接按地址合并生成 ELF，BIN 是写入闪存的字节。这里已提供构建结果。</li><li>仅使用自己的空白实训板。断电核对 SWDIO、SWCLK、GND 和目标电压参考，避免重复供电，BOOT0 拉低。</li><li>上电后选 ST-LINK、SWD，连接并核对芯片 ID 和容量。先备份原程序，有保护即停止。</li><li>选择 p1-3.bin，起始地址 0x08000000。核对会覆盖原程序后再下载，勾选校验，复位观察 PC13。</li></ol><h3>模拟 · 设备未识别怎么办？</h3>" +
      btn("setupBad", "直接擦除") +
      btn("setupGood", "先查驱动与线序"),
  );
actions.setupBad = () =>
  modal(
    "不能擦除。先检查 USB 数据线、驱动、目标电压。" + btn("setup", "返回向导"),
  );
actions.setupGood = () =>
  modal("正确。确认识别型号、目标供电和可恢复备份之后再继续。实物仍待验证。");

const defaults = {
  minutes: 120,
  route: "系统学习",
  deadline: "2026-12-31",
  refs: [],
  talks: [],
  judge: "电力电子",
  exam: "入门",
  theme: "场景",
  layout: "分屏",
  quality: "自动",
  chapter: "绪论",
  trash: [],
  conflicts: [],
  notes: "",
  trials: [],
  voice: false,
};
for (let [k, v] of Object.entries(defaults)) s[k] ??= v;
const independentPassCount = () =>
  new Set(s.attempts.filter((x) => x.ok && !x.help).map((x) => x.key)).size;
function plan() {
  let minutes = Math.max(0, Math.floor(s.minutes)),
    { days, targets: todo, reason } = learningPlan(s);
  let max = Math.min(minutes, todo.length * 30);
  return `<h3>${max} / ${minutes} 分钟</h3><p>${days >= 0 ? "距目标 " + days + " 天" : "请更新目标日期"} · ${s.hardware ? "可安排实板复验" : "未购板，先走仿真"}。${reason}</p>${todo
    .filter((_, i) => i * 30 < minutes)
    .map((j, i) =>
      btn(
        "open:" + j,
        titleOf(j) + "　" + Math.min(30, minutes - i * 30) + " 分钟",
        "wide",
      ),
    )
    .join("")}<p>未排入　${
    todo
      .slice(Math.ceil(minutes / 30))
      .map((i) => titleOf(i))
      .join("、") || "无"
  }</p>${btn("defer", "首项延期")}`;
}
function study() {
  return `<div class="split"><div>${panel("探索路线", btn("learn:index", "自学目录", "primary") + btn("primer", "零基础起点") + btn("passBook", "PWM 通关清单") + select("route", "当前目标", Object.keys(routes)) + '<div id="route">' + routeView() + "</div>")}${panel("知识检索", input("search", "搜索工程和原理") + '<div class="row" id="results">' + results() + "</div>")}${panel("独立能力", `<p>Lv.0 未开始 → Lv.1 能辨认 → Lv.2 能解释 → Lv.3 能独立计算 → Lv.4 能实操排错 → Lv.5 能设计研究和复验。</p><p>PWM 计算　${independentPassCount() ? "Lv.3 · 独立通过 " + independentPassCount() + " 组" : "待取得独立计算证据"}。讲解、实板与研究分别复核。</p>${btn("review", "复习错题与变式")}${btn("coverage", "核对课程证据")}`)}</div>${panel("今日计划", input("minutes", "今天可用分钟", "type=number min=0 max=1440") + input("deadline", "目标日期", "type=date") + check("hardware", "已有开发板") + '<div id="plan">' + plan() + "</div>")}</div>`;
}
function routeView() {
  let path = routes[s.route];
  return `<article class="scope">${s.show ? "" : `<div class="between"><b>研究站 · ${independentPassCount() ? "脉冲观察员" : "见习工程师"}</b><span>${independentPassCount() * 30} XP</span></div>`}
<svg viewBox="0 0 640 272" width="100%" aria-label="科研基地导航"><defs><pattern id="iso" patternUnits="userSpaceOnUse" width="72" height="36"><path d="M0 18L36 0L72 18L36 36Z" fill="none" stroke="#30434d"/></pattern></defs><rect width="640" height="272" fill="url(#iso)"/><polyline fill="none" stroke="#fb9365" stroke-dasharray="6 5" stroke-width="3" points="${path.map((j, i) => [85 + (i % 4) * 156, 78 + 116 * Math.floor(i / 4)]).join(" ")}"/>${path.map((j, i) => `<g data-a="open:${j}" transform="translate(${85 + (i % 4) * 156} ${78 + 116 * Math.floor(i / 4)})" style="cursor:pointer"><path d="M-52 -4v15l52 24 52-24V-4" fill="#376369"/><path d="M-52 -4L0 -29L52 -4L0 21Z" fill="#789291" stroke="#a9e3ce"/><path d="M-29 -14V0L0 14L29 0V-14" fill="#1e343e"/><path d="M-29 -14L0 -28L29 -14L0 0Z" fill="#d2ebdf"/><path d="M-15 -20V-40L0 -32V-12L15 -20V-40L0 -48L-15 -40L0 -32L15 -40" fill="#40636a" stroke="${i < independentPassCount() ? "#ff8b54" : "#68e6c6"}" stroke-width="2"/><text y="54" fill="white" text-anchor="middle" font-size="16">${titleOf(j)}</text></g>`).join("")}</svg></article>${s.show || s.skip ? "" : note("引导员「小栅」　从观察一束脉冲开始，试着描述它的宽度。独立解出新参数可点亮站点。" + btn("skip", "跳过引导"))}<div class="row">${path.map((j) => btn("open:" + j, titleOf(j))).join("")}</div>`;
}
const results = () =>
  courses
    .map(([t, ...rest], i) => [t, i, rest.join("")])
    .filter(([t, i, b]) =>
      (t + b).toLowerCase().includes((s.search || "").toLowerCase()),
    )
    .map(([t, i]) => btn("course:" + i, t))
    .join("") || "没有匹配项";
const chapters = [
  "绪论",
  "调制原理",
  "硬件设计",
  "软件实现",
  "实验与分析",
  "结论与展望",
];
function stats() {
  let count =
      chapters
        .map((k) => s["text" + k] || "")
        .join("")
        .match(/\p{Script=Han}/gu)?.length || 0,
    refs = s.refs.filter((r) => r.ok);
  return note(
    "已写 " +
      count +
      " / 10000 汉字 · 已核文献 " +
      refs.length +
      " / 10 · 已核外文 " +
      refs.filter((r) => r.foreign).length +
      " / 2。按正文汉字计，数字、标点、代码符号不计。" +
      (s.records.some((r) => qualifies(r, "实测"))
        ? "请复核测量证据。"
        : "缺可核查的实测记录。"),
  );
}
function chapter() {
  let k = s.chapter;
  return (
    area(
      "text" + k,
      "章节正文",
      "研究问题 → 变量 → 预测 → 观察 → 偏差 → 局限",
      12,
    ) +
    input("fig" + k, "图表编号与文件名") +
    input("link" + k, "引用实验编号") +
    btn("openRec", "回查原始记录") +
    input("cite" + k, "引用文献编号")
  );
}
function thesis() {
  return `<div id="stats">${stats()}</div><div class="split">${panel("个人论文草稿", select("chapter", "章节", chapters) + '<div id="chapter">' + chapter() + "</div>" + btn("draft", "导出草稿", "primary") + btn("audit", "检查章节"))}${panel("文献与出处", input("refTitle", "文献题名") + input("refUrl", "DOI 或完整出处") + input("edition", "版本 / 页码") + check("foreign", "外文文献") + check("verified", "已打开原文核对") + btn("cite", "登记文献") + s.refs.map((r, i) => `<p>[${i + 1}] ${esc(r.title)} · ${esc(r.url)} · ${esc(r.edition)}　${r.ok ? "已核" : "待核"} ${btn("verifyRef:" + i, "更改状态")}</p>`).join(""))}</div>`;
}
const judges = {
  电力电子: "为什么要设置死区？",
  嵌入式: "如何保证三相同步更新？",
  信号处理: "为什么取 200 点计算基波？",
  实验方法: "如何排除采集遗漏？",
  论文评审: "你的结论能支持哪些工况？",
};
function defense() {
  return panel(
    "模拟评审",
    `<div class="cols">${select("exam", "训练模式", ["入门", "开题", "基础", "技术", "质疑", "演示", "限时压力"])}${select("judge", "评委方向", Object.keys(judges))}</div>${select("examRec", "本机追问材料", ["不引用", ...s.records.map((r) => r.id)])}<div id="question">${question()}</div>${area("response", "我的回答", "先说判断，再给依据和验证方法。", 5)}<div class="row">${btn("reply", "提交回答", "primary")}${btn("again", "重新练习")}${btn("speak", "朗读问题")}${btn("open:circle", "回课复习")}</div><p>语音输入可使用 Windows 自带听写，按 Win + H，先核对系统的联网与隐私设置。网页不主动打开麦克风。</p>${s.talks
      .slice()
      .reverse()
      .map(
        (t) =>
          `<details><summary>${esc(t.judge)} · ${esc(t.q)}</summary><p>${esc(t.a)}</p>${esc(t.feedback)}</details>`,
      )
      .join("")}`,
  );
}
function examPrompt() {
  let scenario = {
    入门: "请用生活中的例子解释，并说出类比的局限。",
    开题: "说明为什么选择这个问题，给出可行性依据。",
    基础: "从物理量、符号与单位开始推导。",
    技术: "说明寄存器设置、时序与误差。",
    质疑: "请举一个能推翻当前解释的反例。",
    演示: "现场操作，先预测再调整参数并保留记录。",
    限时压力: "请在 60 秒内回答，给出一个可验证的数字。",
  };
  let r = findRec(s.examRec);
  return (
    (r
      ? "依据 " +
        r.id +
        "（" +
        r.source +
        "）的预测「" +
        r.predict +
        "」，说明这条记录的局限。"
      : "") +
    judges[s.judge] +
    " " +
    scenario[s.exam]
  );
}
const question = () =>
  note(
    "<b>" +
      esc(s.followup || examPrompt()) +
      "</b>" +
      (s.exam === "限时压力" ? '<div id="countdown"></div>' : ""),
  );
function settings() {
  if (paired)
    return (
      panel(
        "配对笔记",
        area("notes", "学习笔记") +
          note(
            "最多 10000 字符。内容先回传到电脑的临时收件箱，合并前请保留副本。",
          ) +
          btn("exportNote", "导出笔记副本"),
      ) + services()
    );
  return `<div class="split"><div>${panel("本地学习档案", area("notes", "学习笔记") + `<div class="row">${btn("trash", "放入回收站")}${btn("restoreNote", "恢复上条笔记")}${btn("history", "版本历史")}${btn("snapshots", "快照恢复")}</div><h3>备份与迁移</h3>${btn("backup", "导出备份", "primary")} ${btn("archive", "导出研究档案")} ${btn("exportSettings", "选择移交材料")}<label>导入备份<input type=file accept=".json" id="import" aria-label="导入备份"></label><div id="preview"></div>${s.conflicts.map((t, i) => note(esc(t) + btn("mergeNote:" + i, "合入笔记"))).join("")}`)}${panel("真实新手验收", select("trial", "任务", ["识别板卡", "首次烧录", "计算周期", "排查故障", "对照实验", "反向讲解"]) + area("trialNote", "环境、帮助、误解、失败和重试") + select("trialResult", "实际结果", ["待测试", "独立完成", "提示后完成", "未通过"]) + btn("trialSave", "登记真实观察") + note(s.trials.length ? "已登记 " + s.trials.length + " 次，导出研究档案查看。" : "无人参与，待测试"))}</div><div>${panel("工作区", input("username", "本地档案名称") + select("theme", "主题", ["场景", "浅色", "深色", "系统"]) + select("layout", "布局", ["分屏", "单列"]) + input("ratio", "主面板比例", "type=range min=45 max=70") + btn("defaultLayout", "恢复默认布局") + "<small>　Alt + F 切换专注</small>" + select("quality", "画质", ["自动", "低", "中", "高"]) + check("show", "专业演示，隐藏游戏元素") + check("quiet", "减少动态效果") + check("sound", "操作音") + check("music", "原创背景音乐") + btn("apply", "应用设置"))}${services()}</div></div>`;
}
let staged, imported;
function queueNote(notes) {
  if (
    !notes ||
    s.notes === notes ||
    s.conflicts.includes(notes) ||
    s.mergedNotes?.includes(notes)
  )
    return;
  s.conflicts.push(notes);
}
const archive = archiveSession({
  validLocation: (v) =>
    validLocation(v) &&
    validGuide(v.guide) &&
    Number.isInteger(v.stage) &&
    !!courses[v.stage],
  async write(value) {
    await queue;
    if (s.error) throw Error(s.error);
    const saved = await api("state", { id, value });
    id = saved.id;
  },
});
$("dialog").addEventListener("close", () => {
  staged = null;
  archive.clear("dialog");
});
document.addEventListener("change", async (e) => {
  const input = e.target;
  if (input.id !== "import" || !input.files[0]) return;
  const view = $("#preview");
  imported = null;
  view.textContent = "正在校验";
  input.disabled = true;
  try {
    const candidate = await archive.file(input.files[0]);
    if (!input.isConnected) return;
    imported = candidate;
    view.innerHTML = note(
      (candidate.records
        ? "即将恢复 " +
          candidate.records.length +
          " 项实验与 " +
          candidate.attempts.length +
          " 次练习。原版本留在历史中。" +
          btn("restore:file", "确认恢复")
        : "笔记副本 · 仅供核对，不覆盖电脑档案。<pre>" +
          esc(candidate.notes) +
          "</pre>") + btn("merge", "只合并笔记"),
    );
  } catch {
    view.textContent =
      "校验失败或版本不兼容，保留当前档案。请先导出本页再刷新。";
  } finally {
    input.disabled = false;
    input.value = "";
  }
});
let audioCtx,
  beat,
  noteNo = 0;
function tone(f, ms) {
  audioCtx ??= new AudioContext();
  let osc = audioCtx.createOscillator(),
    gain = audioCtx.createGain(),
    t = audioCtx.currentTime;
  osc.frequency.value = f;
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  gain.gain.setValueAtTime(0.024, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + ms);
  osc.start();
  osc.stop(t + ms);
}
function audioMode() {
  clearInterval(beat);
  if (s.music)
    beat = setInterval(
      () =>
        tone(
          [196, 293.66, 349.23, 440, 261.63, 392, 329.63, 246.94][noteNo++ % 8],
          1.6,
        ),
      920,
    );
}
Object.assign(actions, {
  defer() {
    s.defer = !s.defer;
  },
  skip() {
    s.skip = true;
  },
  course(i) {
    s.stage = +i;
    actions.open("teach");
  },
  review() {
    actions.open("challenge");
  },
  coverage() {
    return modal(
      "<h2>证据核对</h2>" +
        checks
          .map(({ label, target }) => btn("open:" + target, label))
          .join(" ") +
        note("入口用于定位，不能代替逐课验收。实板和真人学习效果均待验证。") +
        btn("gaps", "导出缺口"),
    );
  },
  gaps() {
    download(
      "缺口.csv",
      "\ufeff工程,操作记录,真板,教学复核\n" +
        courses
          .map(([n], i) =>
            [
              n,
              s["lab" + i] ? "有笔记" : "缺操作记录",
              "待验证",
              "待逐项复核",
            ].join(","),
          )
          .join("\n"),
    );
    return false;
  },
  openRec() {
    let id = s["link" + s.chapter];
    if (!findRec(id)?.b) return (toast("未找到带原始数据的实验"), false);
    actions.replay(id);
    actions.go(4);
  },
  cite() {
    let url = s.refUrl?.trim(),
      title = s.refTitle?.trim();
    if (
      !title ||
      !url ||
      s.refs.some(
        (r) => r.url.toLowerCase() === url.toLowerCase() || r.title === title,
      )
    )
      return (toast("出处缺失或重复"), false);
    s.refs.push({
      url,
      title,
      edition: s.edition,
      foreign: s.foreign,
      ok: s.verified,
    });
    s.refUrl = s.refTitle = s.edition = "";
    s.verified = false;
  },
  verifyRef(i) {
    s.refs[i].ok = !s.refs[i].ok;
  },
  draft() {
    download(
      "论文草稿.md",
      chapters
        .map(
          (k) =>
            "## " +
            k +
            "\n" +
            (s["text" + k] || "") +
            "\n" +
            [s["link" + k], s["fig" + k], s["cite" + k]].join(" "),
        )
        .join("\n\n") +
        "\n" +
        s.refs
          .map((r) => r.title + " " + r.url + " " + (r.ok ? "已核" : "待核"))
          .join("\n"),
    );
    return false;
  },
  again() {
    s.followup = "";
    s.response = "";
    s.started = Date.now();
  },
  speak() {
    if (window.speechSynthesis)
      speechSynthesis.speak(
        new SpeechSynthesisUtterance(s.followup || examPrompt()),
      );
    return false;
  },
  reply() {
    let a = s.response?.trim();
    if (!a) return (toast("请先回答"), false);
    let q = s.followup || examPrompt();
    s.talks.push({
      q,
      a,
      judge: s.judge,
      exam: s.exam,
      feedback:
        (/\d/.test(a) ? "含数字，核查单位。" : "缺量化依据。") +
        (/测|验证|观察/.test(a)
          ? "提到了核查方法，请复核证据。"
          : "补充可复现实验。"),
    });
    s.followup =
      "你提到「" +
      a.slice(0, 28) +
      "」。" +
      (/过捕获|丢帧/.test(a)
        ? "为什么要复测相同表项？请现场指出质量标志。"
        : /死区/.test(a)
          ? "若改成 12 kHz 和 5 μs，请预测最小脉宽并验证。"
          : /电压|幅值/.test(a)
            ? "请区分比较值推算和引脚实测。"
            : "能给出一个反例，再现场演示如何验证吗？");
    s.response = "";
    s.started = Date.now();
  },
  apply() {
    audioMode();
  },
  exportNote() {
    if (!s.notes || s.notes.length > 10000)
      return (toast("笔记副本需 1～10000 字符"), false);
    download(
      "光轨笔记.json",
      JSON.stringify({ format: "lighttrace-notes-1", notes: s.notes }),
    );
    return false;
  },
  async backup() {
    const value = structuredClone(s);
    download("光轨备份.json", JSON.stringify(await makeBackup(value)));
    s.backupAt = Date.now();
    return false;
  },
  archive() {
    download("毕业研究档案.json", JSON.stringify(archiveData(), null, 2));
    return false;
  },
  async restore(kind = "dialog") {
    document.body.inert = true;
    pending++;
    try {
      const candidate = await archive.restore(kind);
      $("dialog").close();
      s = candidate;
      s.guide ??= newGuide();
      imported = null;
      staged = null;
      toast("恢复已作为新版本保存");
    } catch (error) {
      $("dialog").close();
      toast(error.message);
      s.error = error.message;
    } finally {
      document.body.inert = false;
      pending--;
      draw();
    }
    return false;
  },
  trash() {
    if (s.notes) s.trash.push(s.notes);
    s.notes = "";
  },
  restoreNote() {
    if (s.trash.length)
      s.notes += [s.notes ? "\n" : "", s.trash.pop()].join("");
  },
  merge() {
    if (imported) queueNote(imported.notes);
    archive.clear("file");
    imported = null;
  },
  mergeNote(i) {
    const [note] = s.conflicts.splice(i, 1);
    (s.mergedNotes ??= []).push(note);
    s.notes = [s.notes, note].filter(Boolean).join("\n");
  },
  async history() {
    let list = await api("history");
    return modal(
      "<h2>历史版本</h2><p>选择一版预览版本差异，或导出变化字段。恢复操作另存为新版本。</p>" +
        list
          .map((x) => btn("version:" + x.id, x.id + " · " + x.stamp, "wide"))
          .join(""),
    );
  },
  async version(i) {
    try {
      staged = archive.preview(await api("version/" + i));
    } catch {
      $("dialog").close();
      toast("校验失败，请先导出本页再刷新");
      return false;
    }
    return modal(
      "<h2>恢复前核对</h2>" +
        note(
          "实验 " +
            s.records.length +
            " → " +
            staged.records.length +
            "　练习 " +
            s.attempts.length +
            " → " +
            staged.attempts.length,
        ) +
        "<pre>" +
        esc(staged.notes) +
        "</pre>" +
        note("变化字段 " + esc(Object.keys(changes()).join("、") || "无")) +
        btn("diff", "导出版本差异") +
        btn("restore", "确认恢复"),
    );
  },
  trialSave() {
    if (!s.trialNote) return (toast("请填写真实观察"), false);
    s.trials.push([
      s.trial || "识别板卡",
      s.trialNote,
      s.trialResult || "待测试",
      new Date().toISOString(),
    ]);
    s.trialNote = "";
  },
});
setInterval(() => {
  if ($("#countdown"))
    $("#countdown").textContent = s.started
      ? "剩余 " +
        Math.max(0, 60 - Math.floor((Date.now() - s.started) / 1000)) +
        " 秒"
      : "点重新练习开始 60 秒计时";
}, 500);
let serviceList = [],
  pairLink = "",
  pairMessage = "",
  outbound = "",
  selection = "";
s.conversations ??= [];
s.mentor ??= "基础教师";
s.hintLevel ??= "1 · 方向";
document.addEventListener("selectionchange", () => {
  let t = String(getSelection()).trim();
  if (t) selection = t.slice(0, 1500);
});
function services() {
  if (paired)
    return note(
      "配对复习模式 · 主机只接收笔记副本。进度以电脑为准，其他本次编辑不会写回。编译、真机、AI 与历史版本限电脑。",
    );
  return (
    panel(
      "跨设备复习",
      `<p>仅在可信的私人局域网使用。临时 HTTP 链接未加密，获链接者可读当前课程进度、练习和笔记。手机可发回笔记副本，电脑手动合并。关闭服务后失效。</p>${pairLink ? `<label>配对链接<input readonly aria-label="配对链接" value="${esc(pairLink)}"></label>${btn("unpair", "撤销配对")}${btn("inbox", "接收笔记")}` : btn("pair", "开启配对")}${esc(pairMessage)}`,
    ) +
    panel(
      "可选 AI 导师",
      `<p>仅当前服务进程记住配置。地址须为完整的聊天补全接口，支持 HTTPS 或本机。仅在你确认后发送预览内容，可能产生费用。</p><label>配置名称<input id="svc" value="我的导师"></label><label>完整接口地址<input id="endpoint" type=url></label><label>模型<input id="modelName"></label><label>API Key<input type=password id="secret" autocomplete=off></label>${btn("storeAI", "保存至本次会话")}${select(
        "profile",
        "使用配置",
        serviceList.map((x) => x.name),
      )}${btn("deleteAI", "删除配置")}${select("mentor", "导师", ["基础教师", "电路教师", "C 教练", "定时器专家", "实验导师", "答辩评委"])}${select("hintLevel", "提示等级", ["1 · 方向", "2 · 概念", "3 · 公式", "4 · 步骤", "5 · 示例"])}${area("askText", "我的问题")}${btn("selection", "加入上次选区")} ${btn("currentParam", "加入实验参数")}<p>${btn("preview", "预览发送", "primary")} ${btn("clearChat", "清空对话")}</p>${s.conversations.map((t) => "<details><summary>" + esc(t.q) + "</summary>" + esc(t.a) + "</details>").join("")}`,
    )
  );
}
const svc = async (op, data = {}) => api("service/" + op, data);
const localTip =
  "离线提示 · 先确认周期的起止边沿，再对照表项与数据质量。若缺少边沿，请检查过捕获与传输。";
Object.assign(actions, {
  async pair() {
    try {
      pairLink = (await api("pair", { enable: true })).link;
      pairMessage = "";
    } catch (e) {
      pairMessage = e.message;
    }
  },
  async unpair() {
    await api("pair", { enable: false });
    pairLink = "";
    pairMessage = "已撤销";
  },
  async inbox() {
    for (let t of await api("inbox")) queueNote(t);
    toast("收到的副本显示在备份下方");
  },
  async storeAI() {
    try {
      let name = $("#svc").value.trim();
      serviceList = await svc("store", {
        name,
        url: $("#endpoint").value.trim(),
        model: $("#modelName").value.trim(),
        key: $("#secret").value,
      });
      s.profile = name;
      toast("已保存到进程内存，没有发送请求");
    } catch (e) {
      toast(e.message);
      return false;
    }
  },
  async deleteAI() {
    serviceList = await svc("remove", { name: s.profile });
    s.profile = serviceList[0]?.name || "";
  },
  selection() {
    s.askText = (s.askText || "") + "\n" + selection;
  },
  currentParam() {
    s.askText =
      (s.askText || "") +
      "\n载波 " +
      s.fc +
      " kHz，m=" +
      s.m +
      "，死区 " +
      s.dead +
      " μs";
  },
  clearChat() {
    s.conversations = [];
  },
  preview() {
    let cfg = serviceList.find((x) => x.name === s.profile);
    outbound =
      s.mentor +
      "，请按 " +
      s.hintLevel +
      " 辅导，再问一个核查问题。\n" +
      (s.askText || "");
    return modal(
      "<h2>没有发送</h2><pre>" +
        esc(outbound) +
        "</pre>" +
        (cfg
          ? esc(cfg.url + " · " + cfg.model) + btn("sendAI", "授权本次发送")
          : note(localTip)),
    );
  },
  async sendAI() {
    $("dialog").close();
    try {
      let reply = await svc("ask", {
        name: s.profile,
        text: outbound,
        allow: true,
      });
      s.conversations.unshift({ q: outbound, a: reply.text });
    } catch {
      s.conversations.unshift({ q: outbound, a: "服务失败。" + localTip });
    }
  },
});
if (!paired) serviceList = await svc("list");

actions.primer = () =>
  modal(`<h2>第一次来，先做这一圈</h2><p>不用买任何东西。今天的目标是看懂波形，并在纸上独立算出亮灯时间。</p>
<ol><li>在「接线实验台 → 电路基础」闭合开关。电源提供电压差，回路让电流流过电阻。把电阻加倍，电流会怎样改变？</li><li>在波形图找两个相邻的上升沿。横向是时间，越往右越晚。纵向是电压，越高表示电压越大。真实电路有过渡时间，图中先画成垂直边。</li><li>一秒钟分成一百万微秒。每秒重复 10 000 次，每次正好 100 μs。把占空比改到 30%，亮 30 μs、灭 70 μs。</li><li>在独立挑战换一道题。尝试不看公式说出，改变亮灯比例为什么不会让周期变长？</li></ol>
<details open><summary>硬件、芯片和开发板</summary>硬件是摸得到的器件。STM32 是能执行程序的微控制器。开发板给它接好供电、时钟等外围电路。GPIO 是能被程序配置成输入或输出的引脚。高电平在这个理想模型里记为 3.3 V，低电平记为 0 V。实际输入按数据手册阈值识别。</details>
<details><summary>二进制、位与寄存器</summary>每个二进制位只有 0 和 1。二进制 1011 = 8 + 0 + 2 + 1 = 十进制 11。四位合写成一个十六进制数字，1011 写成 B。寄存器是一组控制硬件的位，如同面板开关，但有些位只读，写之前要先查手册。1 &lt;&lt; 3 得 1000，按位或能把对应位置 1。</details>
<details><summary>第一段 C 怎样读</summary>int hz = 10000 是给一个整数存储位置取名并赋初值。每个语句通常以分号结束。函数把步骤打包，括号放输入，大括号放过程，return 交回结果。编译器把源代码翻译为机器能执行的指令。离线练习生成 WebAssembly，真板要用 ARM 目标。</details>
<details><summary>从循环到指针</summary>表格的第一项编号为 0。长度 2400 的数组最后一项是 2399。for 循环每次移动索引，% 2400 把它绕回表头。结构体把索引、比较值、状态放在一起。&amp;a 取得变量 a 的位置，指针 p 存这个位置，p-&gt;i 就是找到 a 后读取 i 字段。</details>
<details><summary>毕业设计究竟研究什么</summary>逆变器要把直流变成交流。先只研究控制开关的六路低压信号。调制比 m 决定脉冲宽度变化幅度。载波决定每秒有多少次开关机会。死区让两端先都关一会儿。把这三项分别改变，观察脉冲何时变窄，并证明采集过程中没有漏掉边沿。</details>`);
function counterPlot(a, v, tick) {
  let x = 35 + ((tick % (2 * a)) * 270) / a,
    y = 155 - (v / a) * 115;
  return `<svg aria-label="计数轨迹" viewBox="0 0 620 265" width="100%"><g fill="#e1eef5" font-size="14"><text x="35" y="23">ARR = ${a}</text><text x="295" y="24">峰顶</text><text x="35" y="180">0</text><text x="470" y="180">谷底更新</text><text x="40" y="258">PWM1 · 生效比较值 ${v}</text></g><path d="M35 155L305 40L575 155" fill="none" stroke="#a9c9de" stroke-width="3"/><path d="M35 ${y}H575" stroke="#ff9665" stroke-dasharray="5 5"/><path d="M35 196h${(270 * v) / a}v30H${575 - (270 * v) / a}v-30H575" fill="none" stroke="#59e9be" stroke-width="3"/><path d="M${x} 30V234" stroke="white" stroke-dasharray="4 4"/><circle cx="${x}" cy="${40 + (115 * Math.abs(305 - x)) / 270}" r="6" fill="#ff8758"/></svg>`;
}
function bench() {
  let pos = (s.positions ??= [
    [325, 115],
    [95, 52],
    [95, 184],
  ]);
  return `<div class="scope" style="padding:8px"><small style="color:white">可拖动器材，也可用 Tab 选中后按方向键移动 · 绿线为已接，红虚线为缺少</small><svg id="bench" viewBox="0 0 460 245" width="100%" style="touch-action:none">${needs
    .map((v, i) => {
      let [x, y] = pos[[1, 2, 1, 1, 2, 2, 0, 0][i]],
        a = pos[0][0],
        b = pos[0][1];
      return `<path d="${i < 6 ? "M" + (x + 64) + " " + (y + (i % 3) * 12 - 12) + " C235 " + y + " 205 " + b + " " + (a - 64) + " " + (b + i * 11 - 29) : "M" + (a + 64) + " " + (b - 28 + (i % 2) * 14) + "q" + (70 - (i % 2) * 27) + " 20 0 " + (64 - (i % 2) * 30)}" fill="none" stroke="${s.wires.includes(v) ? "#67e9b9" : "#ff8466"}" stroke-width="2" stroke-dasharray="${s.wires.includes(v) ? "none" : "4 5"}"/>`;
    })
    .join(
      "",
    )}${pos.map(([x, y], i) => `<g tabindex="0" role="button" aria-label="移动 ${["STM32", "USB · TTL", "SWD 下载器"][i]}，使用方向键" data-board="${i}" transform="translate(${x} ${y})" style="cursor:move"><rect x="-64" y="-40" width="128" height="80" rx="5" fill="${["#13628d", "#28705e", "#414d62"][i]}" stroke="#7999b0"/><path d="M-56 -32H56M-56 32H56" stroke="#fdd48e" stroke-width="6" stroke-dasharray="5 6"/><text fill="white" font-size="15" text-anchor="middle" y="5">${["STM32", "USB · TTL", "SWD 下载器"][i]}</text></g>`).join("")}</svg></div>`;
}
let moving;
document.addEventListener("pointerdown", (e) => {
  let g = e.target.closest("[data-board]");
  if (!g) return;
  moving = Number(g.dataset.board);
});
document.addEventListener("pointermove", (e) => {
  if (moving == null || !$("#bench")) return;
  let p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    $("#bench").getScreenCTM().inverse(),
  );
  moveInstrument(moving, p);
});
function moveInstrument(index, p) {
  s.positions[index] = [
    Math.min(380, Math.max(66, p.x)),
    Math.min(200, Math.max(45, p.y)),
  ];
  $("#benchBox").innerHTML = bench();
}
document.addEventListener("keydown", (e) => {
  const item = e.target.closest("[data-board]");
  const offset = {
    ArrowLeft: [-8, 0],
    ArrowRight: [8, 0],
    ArrowUp: [0, -8],
    ArrowDown: [0, 8],
  }[e.key];
  if (!item || !offset) return;
  e.preventDefault();
  const i = Number(item.dataset.board),
    [x, y] = s.positions[i];
  moveInstrument(i, { x: x + offset[0], y: y + offset[1] });
  $('[data-board="' + i + '"]').focus();
  save();
});
document.addEventListener("pointerup", () => {
  if (moving != null) {
    moving = null;
    save();
  }
});
actions.wrap = () => {
  s.noWrap = !s.noWrap;
};
function wrapExample() {
  let x = Number(s.startIdx ?? 2388),
    step = Number(s.idxStep ?? 12),
    y = x + step;
  return note(
    !Number.isInteger(y) || x < 0 || x >= 2400 || step < 0
      ? "请输入有效索引"
      : s.noWrap && y >= 2400
        ? "首次越界 · 下次索引 " + y + "，在访问数组之前停止。"
        : x +
          " → " +
          (s.noWrap ? y : y % 2400) +
          " · 字节偏移 " +
          2 * (s.noWrap ? y : y % 2400),
  );
}
const lessons = [
  [
    "GPIO 输出 · 低电平有效",
    "像开关接通回路，但引脚有电流限制",
    "接向 3.3 V 的板载灯点亮时，引脚应输出几？",
    0,
    "LED(1) 写 BSRR 的复位位，把 PC13 拉低。",
    "GPIO 端口配置、BSRR",
  ],
  [
    "软件延时 · 翻转",
    "像节拍器，但循环受编译优化影响",
    "间隔 250 ms 翻转一次，一整轮多少 ms？",
    500,
    "明暗各需一次等待，2 × 250 = 500。",
    "GPIO ODR",
  ],
  [
    "异步通信 · 波特率",
    "每封信都带起止标志，只有收发约定一致才可解码",
    "8N1 下 115200 bit/s 理论每秒最多传几字节？",
    11520,
    "1 起始 + 8 数据 + 1 停止 = 10 位。",
    "USART BRR、CR1",
  ],
  [
    "中断 · 系统滴答",
    "像定时闹钟，服务程序需要时间执行",
    "72 MHz 下 72000 拍用时多少 ms？",
    1,
    "72000 ÷ 72000000 秒 = 1 ms。",
    "Cortex-M3 SysTick LOAD",
  ],
  [
    "周期 · 单向计数",
    "像从第 0 格走到第 7199 格，别漏掉起点",
    "72 MHz 下 10 kHz 单向计数，PSC 为 0，ARR 是多少？",
    7199,
    "7200 格最后的编号是 7199。",
    "TIM1 ARR、CCMR1",
  ],
  [
    "占空比 · 比较值",
    "像分配一段时间，宽度能变但轮长不变",
    "单向一轮 7200 拍，占空比 25%，CCR 为多少？",
    1800,
    "7200 × 0.25 = 1800。",
    "TIM1 CCR1",
  ],
  [
    "上数与下数 · 更新事件",
    "像往返爬楼，顶点只经过一次",
    "72 MHz 下 10 kHz 中心对齐，PSC 为 0，ARR 是多少？",
    3600,
    "72000000 ÷ (2 × 10000) = 3600。",
    "TIM1 CR1.CMS、RCR",
  ],
  [
    "整数定标 · 样本",
    "像把圆周等分成刻度，只能在离散刻度读取",
    "2400 个点，90° 对应第几个索引？",
    600,
    "2400 × 90 / 360 = 600。",
    "查表算法与 lut.h",
  ],
  [
    "取余 · 相位步长",
    "像钟表走过十二点，余数保留超出的部分",
    "2400 点表从 2388 加 12 后索引为多少？",
    0,
    "(2388 + 12) % 2400 = 0。",
    "TIM1 预装载、更新中断",
  ],
  [
    "相序 · 相位差",
    "像等距跑道上的三个标记，方向决定相序",
    "A 为 0，B 落后 120°，B 的非负起始索引是多少？",
    1600,
    "2400 − 2400 / 3 = 1600。",
    "TIM1 CCR1～3",
  ],
  [
    "主端 · 互补端",
    "像跷跷板，但死区期间两边都能关闭",
    "三对主端和互补端一共有几路输出？",
    6,
    "每相 2 路，三相共 6 路。",
    "TIM1 CCER、BDTR",
  ],
  [
    "死区 · 量化",
    "像两扇门之间的等待时间，硬件只能等整数拍",
    "72 MHz 下 2 μs 相当于几拍？",
    144,
    "72 × 2 = 144，DTG = 0x88。",
    "TIM1 BDTR.DTG",
  ],
  [
    "输入捕获 · 直接与间接输入",
    "像按下秒表的分段键，下一次事件可能覆盖前一次",
    "一对互补脉冲各捕获两个边沿，需要几个捕获通道？",
    4,
    "两个输入各用两个通道。",
    "TIM3 CCMR1、CCMR2、CCER",
  ],
  [
    "计数回绕 · 差值",
    "像跨零点计算时差，需知道回绕次数",
    "16 位计数从 65530 到 4，最多回绕一次，间隔几拍？",
    10,
    "65536 − 65530 + 4 = 10。",
    "TIM3 CNT、CCR1～4",
  ],
  [
    "帧 · 缓冲容量",
    "像先记在本子上再誊写，存满要停止",
    "12 kHz 时一轮 240 帧，每帧 18 B，共几字节？",
    4320,
    "240 × 18 = 4320。",
    "SRAM 与 Frame 结构体",
  ],
  [
    "批次 · 确认与回读",
    "像回执，还要核对收到的内容",
    "8 kHz 载波在 20 ms 内应接收几帧？",
    160,
    "8000 × 0.02 = 160。",
    "USART2 收发与 V1 协议",
  ],
  [
    "控制变量 · 重复",
    "像实验台一次只动一个旋钮，无法排除未控制因素",
    "11 个条件位去掉两次重复后共有几种组合？",
    9,
    "4 + 4 + 3 − 2 = 9。",
    "任务书实验要求与开题实验矩阵",
  ],
  [
    "脱机 · 复位默认值",
    "像断开显示器，控制器仍需独立供电",
    "参考工程重启后默认载波是几 kHz？",
    10,
    "reset 调用 setup(10, AMP, 2)，随后才轮询串口。",
    "RCC 复位、启动向量及 reset 函数",
  ],
];
s.answers ??= [];
function lessonCheck(i) {
  let [topic, analogy, q, a, why, source] = lessons[i],
    entry = s.answers.filter((x) => x.i === i).at(-1);
  return `<h3>${topic}</h3><p>${analogy}。</p><p>${q}</p>${input("answer" + i, "本课答案", 'type=number placeholder="只填写数值"')}${btn("testLesson", "核对本课", "primary")} ${btn("criteria", "逐项验收")}${entry ? note((entry.ok ? "回答正确" : "再算一次") + " · 上次提交 " + esc(entry.v) + " · " + entry.kind) : ""}${s.mode === 3 ? note("参考推导　" + why) : ""}<p><small>复核位置　${source} · 硬件以 ST 手册和实际板版次为准。</small></p>`;
}
actions.testLesson = () => {
  let i = s.stage,
    v = s["answer" + i];
  if (v == null || v === "") return (toast("请先填入答案"), false);
  s.answers.push({
    i,
    v,
    ok: v === lessons[i][3],
    kind: ["跟学", "练习", "挑战", "对照参考"][s.mode],
    at: Date.now(),
  });
};
actions.criteria = () => {
  let i = s.stage,
    [n, why, task, fix] = courses[i],
    [topic, analogy, q, a, solution, source] = lessons[i],
    status = s.answers.some((x) => x.i === i && x.ok)
      ? "已有计算练习记录"
      : "缺少证据 · 请提交练习";
  let links = [
    "能复现并解释" + n,
    i ? "先完成 " + courses[i - 1][0] : "先读学习地图的零基础起点",
    analogy,
    topic,
    task,
    topic,
    why,
    "打开对应实验，调整参数并记录观察",
    solution,
    task,
    i < 2
      ? "PC13 板载灯"
      : i < 4
        ? "USART2 与 SWD"
        : i < 12
          ? "TIM1 逻辑输出"
          : "TIM3 回接与 USART2",
    "firmware/p" + (i + 1) + "-" + s.mode + ".c → lab.c",
    "用 SWD 在 reset、目标寄存器写入点设断点，记录第一次偏离",
    i < 5
      ? "为主程序建立时钟、输出和调试基础"
      : i < 12
        ? "建立可复现的调制输出"
        : "验证时序、来源与可复测性",
    fix,
    fix,
    q,
    task,
    "请解释「" + topic + "」如何影响结果，哪些结论还缺实测？",
    source,
  ];
  return modal(
    "<h2>" +
      n +
      " · 20 项</h2>" +
      note(
        status +
          " · " +
          (s["lab" + i] ? "有操作笔记" : "缺少证据 · 操作笔记") +
          " · 实板与课程质量待复核",
      ) +
      links
        .map(
          (v, j) =>
            "<details><summary>" +
            checks[j].label +
            "</summary>" +
            esc(v) +
            "</details>",
        )
        .join(""),
  );
};
s.marks ??= {};
function archiveData() {
  return {
    索引: s.records.map((r) => r.id + " · " + r.source + " · " + r.at),
    研究: s.records,
    截图: s.figures || {},
    工程: courses.map(([title], i) => [
      title,
      s["lab" + i],
      s.answers.filter((x) => x.i === i),
    ]),
    笔记: s.notes,
    分析: s.records.map((r) => [r.id, s["analysis" + r.id], s.marks[r.id]]),
    排查: [s.hyp, s.oral, s.unplug, s.restart],
    文献: s.refs,
    论文: chapters.map((k) => [
      k,
      s["text" + k],
      s["link" + k],
      s["fig" + k],
      s["cite" + k],
    ]),
    答辩: s.talks,
    新手验收: s.trials,
    接线: s.wires,
    代码: s.code,
    器材: [s.boardRev, s.equipment],
    推导: s.attempts,
  };
}
Object.assign(actions, {
  keepExample() {
    let old = s.predict;
    s.predict = "示例 · 仅供练习串口解码";
    try {
      append(s, receive(exampleRaw, null, "合成示例"));
    } catch (e) {
      toast(e.message);
      return false;
    } finally {
      s.predict = old;
    }
    s.kind = "全部";
    toast("示例已保存");
  },
  theory() {
    try {
      let b = batch();
      record(
        "理论",
        null,
        "理想最窄脉宽 " +
          num(b.width) +
          " μs，归一化 AB 峰值 " +
          num((Math.sqrt(3) * b.m) / 2, 6) +
          " · " +
          b.f +
          " kHz / m=" +
          b.m +
          " / " +
          b.dt +
          " μs",
      );
    } catch (e) {
      return (toast(e.message), false);
    }
  },
  latest() {
    actions.replay(s.records.findLast((r) => r.b).id);
  },
  mark() {
    let { cursor, pan, cursorB, zoomT } = s;
    s.marks[s.current] = { cursor, pan, cursorB, zoomT };
    toast("游标已记录");
  },
  async snapshots() {
    let list = await api("snapshots");
    return modal(
      "<h2>每日与实验快照</h2><p>先预览，再确认。恢复写入新版本。</p>" +
        list.map((x) => btn("snap:" + x, esc(x), "wide")).join(""),
    );
  },
  async snap(name) {
    try {
      staged = archive.preview(await api("snap/" + name));
    } catch {
      $("dialog").close();
      toast("校验失败，请先导出本页再刷新");
      return false;
    }
    return modal(
      "<h2>快照预览</h2>" +
        note(
          "当前 " +
            s.records.length +
            " 项，快照 " +
            staged.records.length +
            " 项。",
        ) +
        btn("restore", "确认恢复"),
    );
  },
  exportSettings() {
    return modal(
      "<h2>选择移交材料</h2>" +
        Object.keys(archiveData())
          .map(
            (k) =>
              '<label class="row"><input type=checkbox data-export="' +
              k +
              '" checked>包含' +
              k +
              "</label>",
          )
          .join("") +
        btn("exportPicked", "导出所选", "primary"),
    );
  },
  exportPicked() {
    let obj = archiveData();
    document.querySelectorAll("[data-export]").forEach((x) => {
      if (!x.checked) delete obj[x.dataset.export];
    });
    download("移交.json", JSON.stringify(obj, null, 2));
    $("dialog").close();
    return false;
  },
});
const changes = () =>
  Object.fromEntries(
    [...new Set(Object.keys(s).concat(Object.keys(staged)))]
      .filter((k) => JSON.stringify(s[k]) !== JSON.stringify(staged[k]))
      .map((k) => [k, { 当前: s[k], 预览: staged[k] }]),
  );
actions.diff = () => {
  download("版本差异.json", JSON.stringify(changes(), null, 2));
  return false;
};
s.taskCode ??= "int compare(int arr, int duty){\n  return arr * ___ / 100;\n}";
function practice() {
  return panel(
    "写一个根据占空比求 CCR 的函数",
    `<p>输入 arr 为 1～60000，duty 为 0～100 的整数，返回向下取整的比较值。题目使用中心对齐，使用 int，先乘再除。保持函数名和两个参数不变。</p><div class="row">${btn("task:0", "填空")}${btn("task:1", "独写")}${btn("task:2", "参考实现")}</div>${area("taskCode", "比较值函数", "", 7)}${btn("testFn", "验证函数", "primary")}<div id="judgement">${judgeFn()}</div>`,
  );
}
function judgeFn() {
  let r = s.practiceResult;
  if (!r || s.taskCode !== r.code)
    return "将使用 4 组输入，在隔离的 WebAssembly 实例中逐个编译、运行。";
  return (
    note(
      r.cases.filter((c) => c[3] === "返回值 " + c[2]).length +
        " / 4 · " +
        (r.help ? "参考后练习" : "独立尝试"),
    ) +
    table(
      ["ARR", "百分比", "预期", "编译实得"],
      r.cases.map((c) => c.map(esc)),
    )
  );
}
function bufferLab() {
  return panel(
    "一次采集需要多少内存？",
    `<p>每个 Frame 有 9 个 unsigned short 字段，每个占 2 字节。下面的变量 r 指向当前帧，r-&gt;flags 等同于 (*r).flags。内存地址仅用来练习地址偏移。</p>${input("frameNo", "帧索引", "type=range min=0 max=239")}${check("badFrame", "置位 CC1OF")}<div id="buffer">${memoryView()}</div>${btn("loadBuffer", "在离线 C 练习验证位掩码")}`,
  );
}
function memoryView() {
  let n = s.frameNo || 0;
  return `<pre>r = &amp;store[${n}]\n地址 = 0x20000000 + ${n} × 18\n     = 0x${(0x20000000 + n * 18).toString(16)}\nflags = ${s.badFrame ? "0000001000000000" : "0000000000000000"}\n(flags &amp; (1 &lt;&lt; 9)) != 0 → ${s.badFrame ? "1 · 过捕获，需重测" : "0 · 未发现这一标志"}</pre>`;
}
Object.assign(actions, {
  task(i) {
    s.taskCode = [
      "int compare(int arr, int duty){\n  return arr * ___ / 100;\n}",
      "",
      "int compare(int arr, int duty){\n  return arr * duty / 100;\n}",
    ][i];
    s.fnHelp = +i === 2;
    s.practiceResult = null;
  },
  async testFn() {
    if (paired) return (toast("本机电脑专用"), false);
    let code = s.taskCode,
      help = s.fnHelp,
      cases = [],
      panel = $("#judgement");
    for (let [arr, d] of [
      [3600, 75],
      [4500, 63],
      [3000, 0],
      [3600, 100],
    ]) {
      panel.textContent = "验证中 " + (cases.length + 1) + " / 4";
      let { text } = await api("compile", {
        code: code + "\nint run(void){return compare(" + arr + "," + d + ");}",
      });
      cases.push([arr, d, Math.floor((arr * d) / 100), text]);
    }
    s.practiceResult = { code, help, cases };
    panel.innerHTML = judgeFn();
    save();
    return false;
  },
  loadBuffer() {
    s.code =
      "int run(void){\n unsigned short flags = " +
      (s.badFrame ? 512 : 0) +
      ";\n return (flags & (1 << 9)) != 0;\n}";
    s.codeTab = 0;
    s.compiled = null;
  },
  drill() {
    Object.assign(s, {
      drill: 1,
      arr: 3600,
      fault: true,
      step: 0,
      clk: 72,
      psc: 0,
    });
  },
  repair() {
    if (!s.hyp?.trim() || !s.drill)
      return (toast("请先开始演练并填写假设"), false);
    s.drill = 2;
    s.fault = false;
    s.step = 0;
  },
  passBook() {
    return modal(
      "<h2>PWM · 18 个环节</h2><p>有记录表示做过相关操作，独立掌握需另行评估。</p>" +
        table(
          ["活动", "状态", "复练"],
          milestones.map(({ label, target, observed }, i) => [
            label,
            target === "device"
              ? "待硬件验证"
              : observed(s)
                ? "有记录"
                : "待核对",
            btn("open:" + target, "打开 " + (i + 1)),
          ]),
        ),
    );
  },
});
actions.attach = () => {
  s.figures ??= {};
  s.figures[s.current] = $("#scopePlot").toDataURL();
  toast("截图已关联 · " + s.current);
};
document.addEventListener("change", async (e) => {
  if (e.target.id !== "batchFile" || !e.target.files[0]) return;
  try {
    if (!s.predict?.trim()) throw Error("请先写预测");
    let file = e.target.files[0];
    if (file.size > 80000) throw Error("超过单批大小");
    const raw = await file.text();
    const item = append(s, receive(raw, null, "外部文件 · " + file.name));
    s.kind = "全部";
    draw();
    save();
    toast(
      item.source === "异常"
        ? "异常原帧已保留 · " + item.reason
        : "已导入，来源保留为示例",
    );
  } catch (err) {
    toast(err.message);
    e.target.value = "";
  }
});
actions.defaultLayout = () => {
  s.layout = "分屏";
  s.focus = false;
  s.ratio = 66;
};
document.addEventListener("keydown", (e) => {
  if (e.altKey && e.key.toLowerCase() === "f" && !$("dialog").open) {
    e.preventDefault();
    actions.focus();
    draw();
    save();
  }
});
actions.audit = () => {
  let findings = [],
    used = new Map();
  for (let name of chapters) {
    let title = s["fig" + name]?.trim(),
      src = s["link" + name]?.trim(),
      ref = s["cite" + name]?.trim(),
      body = s["text" + name] || "",
      messages = [];
    if (!body) messages.push("正文为空");
    if (title) {
      let label = title.match(/^[图表]\s*\d+(?:[-.]\d+)*/)?.[0];
      if (!label) messages.push("图表编号格式应为图 1-1 或表 1-1");
      else if (used.has(label))
        messages.push("与" + used.get(label) + "重复编号");
      else used.set(label, name);
    }
    let r = findRec(src);
    if (src && !r) messages.push("未找到实验编号");
    if (body.includes("实测") && !qualifies(r, "实测"))
      messages.push("正文涉及实测，但缺少可核查的完整实测记录");
    if (name === "实验与分析" && !src) messages.push("请链接至少一条实验");
    if (ref)
      for (let no of ref.split(/[ ,，、]+/)) {
        let item = s.refs[Number(no.replace(/[\[\]]/g, "")) - 1];
        if (!item) messages.push("文献未登记 " + esc(no));
        else if (!item.ok) messages.push("文献未核对 " + esc(no));
      }
    findings.push(
      "<h3>" +
        name +
        "</h3><p>" +
        (messages.join("。") || "未触发结构检查项，仍需人工核实") +
        "</p>",
    );
  }
  return modal(
    "<h2>章节检查</h2>" +
      findings.join("") +
      "<small>逐章检查正文、单项图表标签、单个实验号与文献编号。用词匹配无法判断结论真伪。</small>",
  );
};
// modules
window.onbeforeunload = (e) => {
  if (pending) {
    e.preventDefault();
    e.returnValue = true;
  }
};
draw();
