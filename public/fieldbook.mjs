import { chapters, lessons } from "./lessons.mjs";
import { discoveries, collected, matches } from "./discoveries.mjs";
import { verdict } from "./practice.mjs";
import { repaired } from "./beacon.mjs";

const unitNames = [
  "点亮小灯",
  "看懂时间",
  "指挥芯片",
  "画出波浪",
  "追查脉冲",
  "验证结论",
];
const units = chapters.map((_, k) => lessons.filter((l) => l.chapter === k));
const picture = (key) =>
  `<img alt="" width="64" height="64" src="assets/images/${key}.png">`;
const object = (k) => picture("unit" + (k + 1));
const known = (g) => lessons.filter((l) => collected(g, l));
const hand = (l, g) => g.work[l.id]?.findings?.length ?? 0;
const count = (k, g) => units[k].filter((l) => collected(g, l)).length;
const pad = (n) => String(n).padStart(2, "0");
const toLesson = (l, btn) => btn("jump:" + l.id, l.short, "field-link");
export function fieldbook(action, ico) {
  const invite = (g, label = "修复灯塔") =>
    action(
      "beacon:start",
      `<b>修复灯塔</b><small>模拟挑战 · 已修复 ${repaired(g)} / 6</small>`,
      "bc-invite" + (repaired(g) === 6 ? " lit" : ""),
      'aria-label="' + label + '"',
    );
  const route = (l, g, show) =>
    `<nav class="exp-route" aria-label="六个单元">${chapters
      .map((ch, k) => {
        const current = l.chapter === k,
          done = count(k, g) === units[k].length;
        return action(
          "chapter:" + k,
          object(k) +
            `<span>${unitNames[k]}</span>${done && !show ? ico("circle-check") : ""}`,
          "exp-stop" + (current ? " current" : ""),
          `aria-label="第 ${k + 1} 单元 · ${ch}" data-complete="${done}" ${current ? 'aria-current="step"' : ""}`,
        );
      })
      .join("")}</nav>`;
  const title = (
    l,
    g,
    show,
  ) => `<div class="g-intro"><div><div class="g-chapter"><span>第 ${l.chapter + 1} 单元 · ${chapters[l.chapter]}</span>第 ${pad(l.i + 1)} / ${lessons.length} 课</div>
  <h1 id="g-heading" tabindex="-1">${l.title}</h1></div>
  ${show ? "" : action("book", picture("fieldbook") + `<span>发现手册<small data-found>收录 ${known(g).length} / ${lessons.length}</small></span>`, "exp-book", 'aria-label="发现手册"')}</div>
  <p class="g-lead">${l.lead}</p>`;
  function task(l, g, show, model) {
    const { name, steps, takeaway } = discoveries[l.id],
      n = hand(l, g),
      step = steps[n],
      r = g.work[l.id];
    const now = matches(l, n, { ...l.initial, ...r.settings });
    const guide =
      l.id === "loop" && step
        ? !n && r.settings?.wire === 0
          ? "先接回下面的线，再确认上方开关合着。"
          : n && !r.settings?.on
            ? "先合上开关，再检查下方的回程线。"
            : !n && !model
              ? "点下方的「合上开关」，看看圆圈里的叉有什么变化。"
              : step.task
        : step?.task;
    return `<div class="exp-top">${ico(step ? "crosshair" : "circle-check")} <b>${show ? "对照观察" : step ? "动手挑战" : "发现已收录"}</b>
      <div class="exp-meter">${steps.map((_, i) => `<i class="${i < n ? "past" : i === n ? "active" : ""}"></i>`).join("")}</div><span>${Math.min(n + 1, steps.length)} / ${steps.length}</span></div>
      <h2>${step ? step.title : name}</h2>
      <p>${step ? (now ? "当前读数符合这一步。看一下图，再核对这个状态。" : guide) : takeaway}</p>
      ${
        step
          ? now
            ? action("check", "核对当前状态" + ico("check"), "exp-check")
            : `<details class="exp-help"><summary>这一步怎么做？</summary>${step.hint}</details>`
          : `<div class="exp-end">${action("inspect", "回看我的操作" + ico("history"), "plain")}
        ${!r.shown ? action("explain", "试着讲明白" + ico("arrow-down"), "plain") : action("explain", "回看自测" + ico("arrow-down"), "plain")}</div>${!show && l.id === units[l.chapter].at(-1).id ? invite(g) : ""}`
      }
    `;
  }
  function chapter(k, g) {
    const list = units[k];
    return `<div class="field-page">
    <div class="field-head">${object(k)}<div><small>第 ${k + 1} 单元</small><h2>${chapters[k]}</h2></div></div>
    <p>${["从灯能不能亮开始，试着解释电流、电压和测量方向。", "让灯按你安排的节奏闪烁。画出它的时间图，算出每轮亮多久。", "让程序代替你的手，按准确的时刻接通和断开。", "让每轮的宽度跟着高度起伏，再把三组信号错开。", "一段信号不见了。是指令太短，还是记录漏了？", "读懂曲线里的节奏，设计能检验猜想的对照实验。"][k]}</p>
    ${list.map((l) => action("jump:" + l.id, `<span>${pad(lessons.indexOf(l) + 1)}</span>${l.short}<small>${collected(g, l) ? "已收录" : l.id === g.lesson ? "当前课" : hand(l, g) ? "继续动手" : "去看看"}</small>`, "g-row" + (l.id === g.lesson ? " sel" : ""), l.id === g.lesson ? 'aria-current="page"' : "")).join("")}
    ${action("unit:" + k, "第 " + (k + 1) + " 单元练习 · " + verdict(g.drills?.[k]) + ico("arrow-right"), "g-row g-test")}
    ${action("index", "查看全部课程", "plain")}</div>`;
  }
  function book(g) {
    const found = known(g),
      fresh = lessons.find((l) => !collected(g, l));
    return `<div class="field-page">
    <div class="field-head">${picture("fieldbook")}<div><small>已收录 ${found.length} / ${lessons.length}</small><h2>发现手册</h2></div></div>
    ${invite(g)}
    <p>${found.length ? "把答案盖住，试着用自己的话解释。随时可以回到原实验重新验证。" : "每做完一课的动手挑战，这里就会留下你亲手试出的结果。"} </p>
    ${found.length ? action("recall:0", "试着回想" + ico("rotate-ccw"), "primary") : ""}
    ${fresh ? action("jump:" + fresh.id, (found.length ? "下一项 · " : "从这里开始 · ") + fresh.short + ico("arrow-right"), "plain") : ""}
    ${chapters
      .map(
        (name, k) => `<div class="field-unit">
    ${action("chapter:" + k, object(k) + name + `<small>${count(k, g)} / ${units[k].length}</small>`, "field-name")}
    ${units[k]
      .filter((l) => collected(g, l))
      .map((l) =>
        action(
          "inspect:" + l.id,
          ico("check") + discoveries[l.id].name,
          "field-take",
        ),
      )
      .join("")}
    </div>`,
      )
      .join("")}
    <small>手册只记录课堂操作。自测和单元练习另计。</small></div>`;
  }
  const recall = (g, i, flip = false) => {
    const found = known(g),
      l = found[i],
      d = discoveries[l.id];
    return `<div class="field-page"><div class="field-head">${object(l.chapter)}<div><small>回想 ${i + 1} / ${found.length}</small><h2>${l.short}</h2></div></div>
    <h3>${l.id === "loop" ? "电池还在，开关也合着，灯为什么会灭？" : l.say}</h3>
    ${
      flip
        ? `<div class="field-fact"><b>${d.name}</b><p>${d.takeaway}</p></div>${action("jump:" + l.id, "回到实验", "plain")}
      ${i + 1 < found.length ? action("recall:" + (i + 1), "回想下一条" + ico("arrow-right"), "primary") : action("book", "回到手册", "primary")}`
        : `<p>先在脑中演一遍。你改了什么？又看到了什么？</p>${action("flip:" + i, "翻看发现", "primary")}`
    }</div>`;
  };
  function inspect(l, g) {
    const d = discoveries[l.id],
      r = g.work[l.id];
    return `<div class="field-page"><div class="field-head">${object(l.chapter)}<div><small>我的操作 · ${l.short}</small><h2>${d.name}</h2></div></div>
    <p>${d.takeaway}</p>
    ${r.findings
      .map(
        (settings, i) =>
          `<div class="field-log"><span>${pad(i + 1)}</span><div><b>${d.steps[i].title}</b><p>${l.controls
            .map((c) => {
              const n = settings[c.key];
              if (c.toggle) return c.labels[1 - n];
              if (c.labels) return c.labels[c.values.indexOf(n)];
              return c.name + " " + n + c.unit;
            })
            .join(
              " · ",
            )}</p></div>${action("replay:" + l.id + ":" + i, "重看", "plain", 'aria-label="重看第 ' + (i + 1) + ' 步"')}</div>`,
      )
      .join("")}
    ${action("book", "回到手册", "plain")}${toLesson(l, action)}</div>`;
  }
  return { route, title, task, chapter, book, recall, inspect, invite };
}
