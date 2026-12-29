import {
  smallTasks,
  extraTitles,
  modes,
  extension,
  loopProgram,
} from "./deeper.mjs";
import { predictions } from "./predictions.mjs";
import { chapters, lessons, tasks } from "./lessons.mjs";
import { display } from "./demonstrations.mjs";
import {
  units,
  fresh,
  complete,
  verdict,
  countPassed,
  validDrills,
  grade,
} from "./practice.mjs";
import { searchWords } from "./words.mjs";
import { fieldbook } from "./fieldbook.mjs";
import {
  game,
  missions,
  freshMission,
  move,
  nextRepair,
  repaired,
  validBeacon,
} from "./beacon.mjs";
import { instrument, physical } from "./instruments.mjs";
import { motionControls, tapping, preview } from "./movement.mjs";
import { validFindings, observe, collected } from "./discoveries.mjs";

export const firstProgram = (f) =>
  "int run(void){\n  int hz = " + f + ";\n  return 1000000 / hz;\n}";
const byID = new Map(lessons.map((lesson, i) => [lesson.id, { ...lesson, i }]));
const current = (g) => byID.get(g?.lesson) ?? byID.get(lessons[0].id);
const record = (g) => (g.work[current(g).id] ??= {});
const values = (g) => ({ ...current(g).initial, ...record(g).settings });
const noMarks = "还没自测";
const status = (r) =>
  r?.correct
    ? r.assisted || r.missed
      ? "练习后答对"
      : "首次答对"
    : r?.missed
      ? "再想一想"
      : r?.tried
        ? "已动手"
        : noMarks;
export const newGuide = (open = false) => ({
  open,
  lesson: lessons[0].id,
  work: {},
});
export function validGuide(g) {
  const dict = (x) => x && typeof x === "object" && !Array.isArray(x);
  if (g === undefined) return true;
  if (
    !dict(g) ||
    typeof g.open !== "boolean" ||
    !byID.has(g.lesson) ||
    !dict(g.work) ||
    !validDrills(g) ||
    !validBeacon(g)
  )
    return false;
  if (
    g.visited !== undefined &&
    (!Array.isArray(g.visited) ||
      g.visited.length > 20 ||
      !g.visited.every((k) => byID.has(k)))
  )
    return false;
  if (g.scroll !== undefined && (!Number.isFinite(g.scroll) || g.scroll < 0))
    return false;
  for (const [id, r] of Object.entries(g.work)) {
    const l = byID.get(id);
    if (!l || !dict(r) || !validFindings(l, r)) return false;
    if (r.settings !== undefined) {
      if (!dict(r.settings)) return false;
      for (const [k, v] of Object.entries(r.settings)) {
        const spec = l.controls.find((t) => t.key === k);
        if (!spec || !spec.values.includes(v)) return false;
      }
    }
    if (
      r.oral !== undefined &&
      (typeof r.oral !== "string" || r.oral.length > 3000)
    )
      return false;
    if (
      [
        "tried",
        "missed",
        "correct",
        "assisted",
        "shown",
        "why",
        "reference",
        "observed",
        "reveal",
      ].some((k) => r[k] !== undefined && typeof r[k] !== "boolean")
    )
      return false;
    if (r.pick !== undefined && !l.options.some((_, i) => i === r.pick))
      return false;
    if (r.pred !== undefined && ![0, 1].includes(r.pred)) return false;
    if (r.extra !== undefined && !modes[id]?.includes(r.extra)) return false;
    if (r.observed && r.pred === undefined) return false;
    if (
      r.pick !== undefined &&
      (!r.shown ||
        r.correct !== (r.pick === l.answer) ||
        (!r.correct && !r.missed))
    )
      return false;
    if (r.correct !== undefined && r.pick === undefined) return false;
  }
  return true;
}
export const related = (s) =>
  s.page === 5
    ? tasks[s.stage]
    : [
        ["duty", "count", "units", "count"][s.tab],
        ["code", "divide", "serial"][s.codeTab ?? 0],
        ["ground", "pins", "board", "ohm"][s.boardTab ?? 0],
        ["phase", "dead", "spectrum"][s.model ?? 0],
        ["study", "study", "capture", "serial"][s.researchTab ?? 0],
        null,
        null,
        "report",
        "report",
        null,
      ][s.page];
const digits = (i) => String(i + 1).padStart(2, "0");
export function guideUI({
  btn,
  ico,
  esc,
  modal,
  icons,
  state,
  draw,
  save,
  open,
  paired,
}) {
  const get = () => (state().guide ??= newGuide());
  const action = (name, label, css = "", attrs = "") =>
    btn("learn:" + name, label, css, attrs);
  const book = fieldbook(action, ico);
  let model = true;
  let stopPreview;
  function stopMotion() {
    stopPreview?.();
    stopPreview = undefined;
  }
  const jump = (target, label, css = "", attrs = "") =>
    action("jump:" + target, label, css, attrs);
  const summary = (g) => {
    let rs = Object.values(g.work);
    return `动手 ${rs.filter((r) => r.tried).length} 课　答对 ${rs.filter((r) => r.correct).length} 课`;
  };
  const seg = (l, t) => l.options[t];
  const lookup = (q) => {
    const g = get(),
      topic = g.open ? g.lesson : related(state());
    const terms = searchWords(q, topic);
    return terms.length
      ? terms
          .map(
            ([term, meaning, id]) =>
              `<div class="word-item"><b>${esc(term)}</b><p>${esc(meaning)}</p>${action("related:" + id, "跟着图学 · " + byID.get(id).short, "plain")}</div>`,
          )
          .join("")
      : "没有找到。试试更短的词，例如“电压”或“PWM”。";
  };
  // Store focus information in this tab only. Keep the saved lesson history portable.
  let anchor, labAnchor;
  const backStack = [];
  function locationHere() {
    const el = document.activeElement;
    const attr = ["data-guide", "data-k", "data-a"].find((x) =>
      el?.hasAttribute(x),
    );
    return {
      y: window.scrollY,
      selector: attr
        ? "[" + attr + '="' + CSS.escape(el.getAttribute(attr)) + '"]'
        : null,
      caret: el?.selectionStart,
    };
  }
  function restoreFocus(place) {
    if (!place) return;
    const el = place.selector && document.querySelector(place.selector);
    if (el) {
      el.focus({ preventScroll: true });
      if (place.caret != null) el.setSelectionRange(place.caret, place.caret);
    }
    window.scrollTo(0, place.y);
  }
  function words() {
    anchor = locationHere();
    modal(
      `<div class="words"><h2>查词</h2><small>按 Alt + W 可在学习时随时查词。</small><label>查术语<input type="search" aria-label="查术语" placeholder="输入中文或缩写，例如“周期”" data-guide="lookup"></label><div id="wordList">${lookup("")}</div></div>`,
    );
    document.querySelector("[data-guide=lookup]").focus();
    return false;
  }
  function firstDay() {
    return modal(`<div class="g-plan"><h2>第一天怎么学</h2>
   <p>不用开发板。今天只研究一条路和两个读数。先说出猜想，动手试，再把原因讲给自己听。没想通就停下来，明天从原处继续。</p>
   ${[
     [
       "0～25 分钟",
       "loop",
       "开关合上后，再拆掉一段线。用手指找到电流走不通的地方。",
     ],
     [
       "25～55 分钟",
       "ohm",
       "把电阻加倍。电流会跟着变大吗？说一说，为什么电池没换，读数却变了。",
     ],
     ["55～65 分钟", null, "休息一下。合上眼，在脑中顺着刚才的路走一圈。"],
     [
       "65～100 分钟",
       "ground",
       "用两支表笔试出正数、零和负数。每次都先说清从哪一点量起。",
     ],
     [
       "100～120 分钟",
       "test",
       "换个生活场景，自己试一次。需要提示就点开，明天可以换一组条件再练。",
     ],
   ]
     .map(
       ([time, id, task]) =>
         `<div class="g-period"><b>${time}</b><div>${task}<br>${!id ? "" : id === "test" ? action("unit:0", "试试第一单元", "primary") : jump(id, byID.get(id).short + ico("arrow-right"), "plain")}</div></div>`,
     )
     .join("")}
   </div>`);
  }
  function exercise(k, op = "unit", answer) {
    const g = get(),
      tests = (g.drills ??= {}),
      r = (tests[k] ??= fresh());
    let message = "";
    if (op === "again" && complete(r)) {
      const variant = 1 - r.variant;
      Object.assign(r, fresh(), {
        variant,
        results: r.results,
        helped: r.results[variant] !== undefined,
      });
    }
    const task = units[k][r.variant];
    if (!complete(r)) {
      if (op === "aid") r.hint = r.helped = true;
      if (op === "solve") {
        const result = grade(
          task.steps[r.step],
          answer ?? document.querySelector("#g-answer").value,
        );
        if (result.ok) {
          r.step++;
          r.hint = false;
          if (complete(r)) r.results[r.variant] = !r.helped;
        } else {
          message = result.message;
          if (!result.invalid) r.helped = true;
        }
      }
    }
    if (g.revisit === k) delete g.revisit;
    const q = task.steps[r.step];
    modal(`<div class="g-unit"><h2 tabindex="-1">第 ${k + 1} 单元练习</h2>
     <h3>${task.title}</h3><p>${task.situation}</p>
     ${task.steps
       .slice(0, r.step)
       .map(
         (s, i) => `<div class="g-done">第 ${i + 1} 步　${s.explanation}</div>`,
       )
       .join("")}
     ${
       q
         ? `<h3 tabindex="-1" id="g-step">第 ${r.step + 1} 步　${q.question}</h3>
       ${q.choices ? q.choices.map(([title], i) => action("solve:" + k + ":" + i, title, "g-choice")).join("") : `<div class="g-answer"><label>我的答案（${q.unit}）<input type="text" id="g-answer" maxlength="18" aria-label="我的答案（${q.unit}）" autocomplete="off" data-step="${k}"></label>${action("solve:" + k, "检查这一步", "primary")}</div>`}
       ${message ? `<p tabindex="-1" class="g-reason" role="status">${message}</p>` : ""}
       ${r.hint ? `<p class="g-hint" tabindex="-1">${q.hint}</p>` : action("aid:" + k, "这一步的提示", "link")}
       ${action("review:" + k, "回课里看 · " + byID.get(q.lesson).short, "link")}`
         : `<h3 id="g-step" tabindex="-1">${verdict(r)} · 讲给自己听</h3><p>${task.explain}</p>
       ${action("again:" + k, "换组条件再练", "primary")}`
     }
       ${action("index", "回到目录", "plain")}
       <small>${paired ? "配对端练习只在本页有效。" : "两步都答对才算完成。"}使用提示、回课或重试都会记作练习。结果只用于自学。</small>
     </div>`);
    const dest =
      document.querySelector(".g-unit .g-reason, .g-unit .g-hint") ??
      document.querySelector(
        op === "unit" || op === "again" ? ".g-unit h2" : "#g-step",
      );
    dest.focus({ preventScroll: true });
    dest.scrollIntoView({ block: "nearest" });
    if (!paired) save();
    return false;
  }
  function index() {
    const g = get(),
      l = current(g),
      redo = lessons.filter(
        (item) => g.work[item.id]?.missed || g.work[item.id]?.assisted,
      );
    const weak = units.flatMap((_, k) => {
      const r = g.drills?.[k];
      return r?.helped && !r.results.includes(true)
        ? [action("unit:" + k, "第 " + (k + 1) + " 单元", "link")]
        : [];
    });
    return modal(`<div class="g-index"><h2>自学目录</h2><p>可跳过熟悉的内容。共 ${lessons.length} 课，${summary(g)}。</p><b>单元练习 ${countPassed(g)} / ${units.length}</b>
    ${action("plan", "第一天怎么学", "link")}
    ${redo.length || weak.length ? `<div class="g-review"><b>建议再练</b> ${redo.map((item) => jump(item.id, item.short, "link")).join("")}${weak.join("")}</div>` : ""}
    ${chapters
      .map((ch, k) => {
        const list = lessons.filter((item) => item.chapter === k);
        return `<h3>${ch}<small>答对 ${list.filter((item) => g.work[item.id]?.correct).length} / ${list.length}</small></h3>${list
          .map((item) => {
            const p = byID.get(item.id);
            return jump(
              p.id,
              `<span>${digits(p.i)}</span> ${p.title}<small>${p.id === l.id && g.open ? "当前课" : status(g.work[p.id])}</small>`,
              "g-row" + (p.id === l.id && g.open ? " sel" : ""),
            );
          })
          .join("")}
       ${action("unit:" + k, "第 " + (k + 1) + " 单元练习　" + verdict(g.drills?.[k]), "g-row g-test")}`;
      })
      .join("")}</div>`);
  }
  const pathButton = () =>
    action(
      "resume",
      ico("book-open") + "零基础自学",
      get().open ? "active" : "",
    );
  function bridge() {
    let g = get(),
      l = byID.get(related(state()));
    if (state().show || !l) return "";
    return `<div class="g-bridge">${jump(l.id, ico("lightbulb") + "看不懂？先试一试 · " + l.short, "plain")}<div class="row">${action("words", ico("book-a") + "查词", "plain")}${action("resume", "继续自学 " + digits(current(g).i) + ico("arrow-right"), "plain")}</div></div>${state().page === 5 && state().mode === 0 ? `<div class="g-offline"><b>没有开发板，也能先练这一步</b><p>${smallTasks[state().stage]}</p>${jump(l.id, "先试小任务", "plain")}</div>` : ""}`;
  }
  function navigate(target) {
    const g = get();
    if (!g.open) {
      labAnchor = document.querySelector(".words") ? anchor : locationHere();
      g.scroll = Math.round(labAnchor?.y ?? window.scrollY);
      g.open = true;
    }
    if (byID.has(target)) g.lesson = target;
    document.querySelector("dialog").close();
    document.querySelector("aside").classList.remove("open");
    window.scrollTo(0, 0);
  }
  function controls(l, v) {
    return l.controls
      .map((c) => {
        const val = v[c.key];
        if (c.toggle)
          return action(
            "set:" + c.key + ":" + Number(!val),
            c.labels[val],
            c.primary ? "primary" : "g-toggle",
          );
        if (c.labels)
          return `<div role="group" aria-label="${c.name}" class="g-segment">${c.values.map((n, i) => action("set:" + c.key + ":" + n, c.labels[i], val === n ? "sel" : "", "aria-pressed=" + (val === n))).join("")}</div>`;
        return `<label class="g-slider"><span>${c.name}</span><output data-read="${c.key}">${val}${c.unit}</output><input type="range" aria-label="${c.name}" data-guide="${c.key}" min="${c.values[0]}" max="${c.values.at(-1)}" step="${c.step}" value="${val}"></label>`;
      })
      .join("");
  }
  function problem(l, r) {
    const outcome = r.pick === undefined ? "" : seg(l, r.pick)[1];
    return `<div class="g-question" aria-labelledby="g-task">
    <h3 tabindex="-1" id="g-task">${l.question}</h3>
    ${l.options.map(([txt], i) => action("pick:" + i, txt, "g-choice" + (i === r.pick ? " sel" : ""), "aria-pressed=" + (i === r.pick))).join("")}
    <div role="status">${outcome ? `<p class="g-reason"><b>${status(r)}。</b>${outcome}</p>` : ""}</div>
    ${r.assisted ? `<p class="g-hint">${l.hint}</p>` : r.correct ? "" : action("hint", "给我一个提示", "link")}
    <label>用自己的话讲一遍<textarea rows="3" data-guide="oral" maxlength="3000" aria-label="用自己的话讲一遍" placeholder="${l.say}">${esc(r.oral)}</textarea></label>
    ${r.reference ? `<p class="g-example">${l.example}</p>` : action("reference", "对照一种讲法", "link")}
    <small>选择题只记录本题结果。自己的讲解留作复习，${paired ? "配对端练习只在当前页面有效。" : "可以稍后回来修改。"}</small>
    </div>`;
  }
  function changedTrial(l, r) {
    return (
      r.observed &&
      Object.entries(predictions[l.id].change).some(
        ([k, v]) => (r.settings?.[k] ?? l.initial[k]) !== v,
      )
    );
  }
  function predict(l, r) {
    const t = predictions[l.id],
      choice = r.pred;
    if (r.observed)
      return `<div class="g-observation" tabindex="-1" role="status"><div class="g-prior" ${changedTrial(l, r) ? "" : "hidden"}>上次验证 · ${t.question}${action("verify", "重看刚才的条件", "link")}</div><b>${choice === t.right ? "和你想的一样" : "猜想和现象不同"}</b><p>你选了“${t.choices[choice]}”。${t.observe}</p></div>`;
    return `<div class="g-predict"><h3>先猜一猜</h3><p>${t.question}</p>
      <div class="g-segment">${t.choices.map((opt, i) => action("guess:" + i, opt, choice === i ? "sel" : "", "aria-pressed=" + (choice === i))).join("")}</div>
      ${choice === undefined ? "" : action("verify", "按这个条件试", "primary")}
     </div>`;
  }
  function figure(l, v, r) {
    return physical(l.id)
      ? instrument(l.id, v, r, model, action, ico)
      : display(l.id, v);
  }
  function tools() {
    const g = get(),
      l = current(g);
    return `<div class="g-tools">${action("index", ico("list-tree") + "自学目录", "plain")}
      ${action("words", ico("book-a") + "查词", "plain")}
      ${l.chapter === 0 ? action("plan", ico("calendar-days") + "第一天怎么学", "plain") : ""}
      ${action("goal", ico("flag") + "毕设要做什么", "plain")}</div>`;
  }
  function page() {
    let g = get(),
      l = current(g),
      r = record(g),
      v = values(g),
      show = state().show,
      next = lessons[l.i + 1],
      prev = lessons[l.i - 1];
    return `<div class="guide">
    ${book.route(l, g, show)}
    ${!show && g.repair !== undefined ? action("beacon:resume", "继续修复灯塔" + ico("arrow-right"), "exp-back plain") : ""}
    ${g.visited?.length ? action("previous", ico("undo-2") + "回到刚才的课", "plain exp-back") : ""}
    ${g.scroll !== undefined ? action("return", ico("undo-2") + "返回原处", "plain exp-back") : ""}
    ${g.revisit !== undefined ? action("unit:" + g.revisit, "继续刚才的练习", "primary") : ""}
    ${book.title(l, g, show)}
    <div class="g-grid">
      <div class="exp-mission${collected(g, l) ? " recorded" : ""}" role="region" aria-label="当前实验目标" aria-live="polite" aria-atomic="true">${book.task(l, g, show, model)}</div>
      <div class="g-bench">
        ${motionControls(l, action, ico)}
        <div class="g-figure ${physical(l.id) ? "exp-loop" + (model ? " exp-model" : "") : ""}" id="g-demo">${figure(l, v, r)}</div>
        <div class="exp-pads">${tapping(l, v, action)}</div>
        <div class="g-controls" role="group" aria-label="实验操作">${controls(l, v)}${action("reset", ico("rotate-ccw") + "重置", "plain g-reset", 'aria-label="恢复初始条件" title="恢复初始条件"')}</div>
      </div>
      <div class="exp-response">
      <section class="g-read">
      ${predict(l, r)}
      <div class="g-why" id="g-why" ${r.tried || r.reveal || r.shown ? "" : "hidden"}><h3>为什么？</h3><p>${l.why}</p>
      ${action("why", (r.why ? "收起" : "再深一步") + " · " + l.term + ico(r.why ? "chevron-up" : "chevron-down"), "g-more", "aria-expanded=" + !!r.why)}
      ${r.why ? `<div class="g-depth"><p>${l.deep}</p><p>${l.limit}</p></div>` : ""}</div>
      ${action("reveal", "直接看原理", "link g-skip", r.tried || r.reveal || r.shown ? "hidden" : "")}
      ${extraTitles[l.id] ? `<div class="g-add">${action("toggleMore", extraTitles[l.id] + ico(r.extra === undefined ? "chevron-down" : "chevron-up"), "g-more", "aria-expanded=" + (r.extra !== undefined))}${r.extra === undefined ? "" : extension(l.id, l.id === "dead" ? v.wait : l.id === "phase" ? v.angle : r.extra, action, esc)}</div>` : ""}
      ${r.shown ? problem(l, r) : action("quiz", ico("message-circle-question") + "我来解释", "g-quiz")}
      </section>
      ${!show && l.id === "loop" ? book.invite(g, "打开灯塔挑战") : ""}
      </div>
    </div>
    <details class="exp-more"><summary>${ico("compass")} 自由探索 · ${l.prompt}</summary><p>${l.tryIt}</p></details>
    <div class="g-link"><div><b>和毕设的关系</b>　${l.goal}</div>${action("apply", l.link + ico("arrow-up-right"), "plain")}</div>
    ${l.chapter !== next?.chapter ? `<div class="g-challenge"><span>换个情境试试，能把原因讲出来吗？</span>${action("unit:" + l.chapter, "第 " + (l.chapter + 1) + " 单元练习", "g-test")}</div>` : ""}
    <div class="g-nav">${prev ? jump(prev.id, ico("arrow-left") + "上一课") : ""}<div class="g-spacer"></div>${next ? `<div class="exp-next"><small>下一课 · ${next.short}</small>${next.title}</div>` + jump(next.id, "下一课" + ico("arrow-right"), "primary") : action("index", "回顾各课", "primary")}</div>
    </div>`;
  }
  return {
    page,
    tools,
    stopMotion,
    pathButton,
    bridge,
    summary: () => summary(get()),
    index,
    input(el) {
      const k = el.dataset.guide;
      if (!k) return;
      if (k === "lookup") {
        document.getElementById("wordList").innerHTML = lookup(el.value);
        return;
      }
      const g = get(),
        l = current(g),
        r = record(g);
      if (k === "oral") r.oral = el.value;
      else {
        const c = l.controls.find((t) => t.key === k),
          v = Number(el.value);
        if (!c?.values.includes(v)) return;
        stopMotion();
        (r.settings ??= {})[k] = v;
        r.tried = true;
        const advanced = observe(l, r, values(g));
        if (advanced || document.querySelector(".exp-check")) {
          const card = document.querySelector(".exp-mission");
          card.innerHTML = book.task(l, g, state().show, model);
          card.classList.toggle("recorded", collected(g, l));
          if (collected(g, l))
            document.querySelector(".exp-route").outerHTML = book.route(
              l,
              g,
              state().show,
            );
          const total = document.querySelector("[data-found]");
          if (total)
            total.textContent =
              "收录 " +
              lessons.filter((item) => collected(g, item)).length +
              " / " +
              lessons.length;
          icons();
        }
        const prior = document.querySelector(".g-prior");
        if (prior) prior.hidden = !changedTrial(l, r);
        if (l.id === "phase" && r.extra !== undefined) {
          document.querySelector(".g-extra").outerHTML = extension(
            l.id,
            v,
            action,
            esc,
          );
        }
        document.querySelector("#g-why").hidden = false;
        document.querySelector(".g-skip").hidden = true;
        document.querySelector(".g-reset").hidden = false;
        document.querySelector("[data-read=" + k + "]").textContent =
          v + c.unit;
        document.querySelector("#g-demo").innerHTML = display(l.id, values(g));
        document.querySelector(".exp-pads").innerHTML = tapping(
          l,
          values(g),
          action,
        );
      }
      if (!paired) save();
    },
    async perform(type, key, arg) {
      const g = get(),
        l = current(g),
        r = record(g);
      let focus = null;
      const playing = document.querySelector("#g-demo")?.dataset.playing;
      stopMotion();
      switch (type) {
        case "beacon": {
          const pending = nextRepair(g);
          let k = g.beaconAt ?? 0;
          if (key === "go") k = +arg;
          if (key === "resume") k = g.repair;
          if (
            key === "next" ||
            (key === "start" && (!g.beacon?.[k] || g.beacon[k].solved))
          )
            k = pending < 0 ? 0 : pending;
          if (!missions[k]) return false;
          g.beaconAt = k;
          const store = (g.beacon ??= {});
          const t = (store[k] ??= freshMission(k));
          store[k] = move(k, t, key, +arg);
          if (key === "check" && t.solved) {
            document.querySelectorAll("main .bc-invite").forEach((el) => {
              el.querySelector("small").textContent =
                "模拟挑战 · 已修复 " + repaired(g) + " / " + missions.length;
              el.classList.toggle("lit", repaired(g) === missions.length);
            });
          }
          if (key === "lesson") {
            g.repair = k;
            navigate(missions[k].lesson);
            focus = "#g-heading";
            break;
          }
          if (
            key === "go" ||
            key === "next" ||
            key === "resume" ||
            key === "start"
          )
            delete g.repair;
          document.querySelector('[data-a="learn:beacon:resume"]')?.remove();
          const keep = ["set", "turn"].includes(key);
          const before = document.activeElement?.dataset.a;
          modal(game(g, k, action, key));
          const d = document.querySelector("dialog");
          const target = keep
            ? d.querySelector('[data-a="' + CSS.escape(before) + '"]')
            : d.querySelector(
                key === "check" || key === "hint"
                  ? ".bc-feedback"
                  : ".bc-page h3",
              );
          target?.focus({ preventScroll: true });
          if (!keep) d.scrollTop = 0;
          target?.scrollIntoView({ block: "nearest" });
          if (!paired) save();
          return false;
        }
        case "play":
          if (!playing)
            stopPreview = preview(l, values(g), () => figure(l, values(g), r));
          return false;
        case "book":
          return modal(book.book(g));
        case "chapter":
          return modal(book.chapter(+key, g));
        case "recall":
        case "flip":
          return modal(book.recall(g, +key, type === "flip"));
        case "inspect":
          return modal(book.inspect(key ? byID.get(key) : l, g));
        case "replay": {
          const target = g.work[key];
          target.settings = { ...target.findings[+arg] };
          navigate(key);
          focus = "#g-demo";
          break;
        }
        case "view":
          model = !!+key;
          focus = '[data-a="learn:view:' + key + '"]';
          break;
        case "check":
          observe(l, r, values(g));
          focus = ".exp-mission";
          break;
        case "goal":
          return modal(
            `<h2>从这盏灯到你的毕设</h2><p>想让一组只能开和关的开关，拼出像波浪一样起伏的效果。先练习让灯每轮亮不同的时间，再让一块会运行程序的小芯片（STM32）精确控制时间。</p><p>接着让三组信号错开节拍，模仿三相交流的节奏。真正的逆变器能把直流变成交流。这里研究控制指令，只做低压信号的模拟和测量。</p><p>最后要回答一个问题。明明发了“开”的命令，为什么图上偶尔少了一小段？可能是命令太短，也可能是记录漏了。你要学会设计实验把两种原因分开。</p>${action("index", "查看学习顺序", "primary")}`,
          );
        case "plan":
          return firstDay();
        case "unit":
        case "aid":
        case "solve":
        case "again":
          return exercise(+key, type, arg);
        case "review": {
          const trial = g.drills[key];
          trial.helped = true;
          g.revisit = +key;
          navigate(units[key][trial.variant].steps[trial.step].lesson);
          focus = "#g-heading";
          break;
        }
        case "index":
          return index();
        case "words":
          return words();
        case "related":
          if (g.open && key === l.id) {
            document.querySelector("dialog").close();
            restoreFocus(anchor);
            return false;
          }
          if (g.open) {
            g.visited = [...(g.visited ?? []), l.id].slice(-20);
            backStack.push({ ...anchor, id: l.id });
            if (backStack.length > 20) backStack.shift();
          }
          navigate(key);
          focus = "#g-heading";
          break;
        case "previous": {
          const prior = g.visited.pop(),
            pos = backStack.pop();
          navigate(prior);
          if (pos?.id === prior) {
            draw();
            restoreFocus(pos);
            if (!paired) save();
            return false;
          }
          focus = "#g-heading";
          break;
        }
        case "jump":
        case "resume":
          if (type === "jump") {
            g.visited = [];
            backStack.length = 0;
          }
          navigate(key);
          focus = "#g-heading";
          break;
        case "return":
          g.open = false;
          draw();
          restoreFocus(labAnchor ?? { y: g.scroll ?? 0 });
          if (!paired) save();
          return false;
        case "lab":
          open("intro");
          return;
        case "preserve":
          open(l.target);
          return;
        case "keep":
          open("editor");
          return;
        case "toggleMore":
          if (r.extra === undefined) r.extra = modes[l.id][0];
          else delete r.extra;
          focus = '[data-a="learn:toggleMore"]';
          break;
        case "more":
          if (!modes[l.id].includes(+key)) return false;
          r.extra = +key;
          if (l.id === "dead" || l.id === "phase") {
            (r.settings ??= {})[l.id === "dead" ? "wait" : "angle"] = +key;
            r.tried = true;
          }
          focus =
            l.id === "code"
              ? '[data-a^="learn:more:"]'
              : '[data-a="learn:more:' + key + '"]';
          break;
        case "compileDemo":
        case "replaceDemo":
        case "use":
        case "apply": {
          const v = values(g),
            s = state();
          if (
            type === "apply" &&
            ["sine", "spwm", "phase", "dead", "table"].includes(l.id) &&
            [s.parent, s.question, s.predict, s.observation].some((x) =>
              x?.trim(),
            )
          ) {
            return modal(
              "<h2>研究档案里有正在填写的内容</h2><p>课堂参数会改变仿真和研究共用的设置。保留设置可以继续原来的实验，问题、预测和观察都会留下。</p>" +
                action("preserve", "保留研究设置", "primary") +
                (s.parent
                  ? "<p>正在复测。可先回到研究档案完成本次复测。</p>"
                  : action("use", "采用本课参数")),
            );
          }
          if (l.id === "code") {
            const demo = ["compileDemo", "replaceDemo"].includes(type);
            if (
              ["apply", "compileDemo"].includes(type) &&
              s.code.trim() &&
              s.code !== loopProgram &&
              ![8000, 10000, 12000].some((h) => s.code === firstProgram(h))
            )
              return modal(
                "<h2>工坊里已有你写的代码</h2><p>可以保留它，也可以换成本课的示例。</p>" +
                  action("keep", "保留我的代码", "primary") +
                  action(demo ? "replaceDemo" : "use", "换成本课示例"),
              );
            s.code = demo ? loopProgram : firstProgram(v.f);
            s.compiled = null;
            s.line = 0;
          }
          if (l.id === "units") {
            s.hz = v.f * 1000;
            s.duty = v.d;
          }
          if (l.id === "pins") {
            s.stage = 0;
          }
          if (l.id === "ohm") {
            s.ohms = v.r;
            s.on = !!v.on;
          }
          if (l.id === "loop") {
            s.on = !!(v.on && v.wire);
          }
          if (l.id === "dead" || l.id === "table") {
            s.fc = String(v.f);
            s.sampleNo = l.id === "table" ? ((v.turn % 100) * v.f) / 5 : 0;
            s.inject = "正常";
            if (l.id === "dead") {
              s.m = 0.9;
              s.dead = v.wait;
              s.sampleNo = 15 * v.f;
            }
          }
          if (["sine", "spwm", "phase"].includes(l.id)) {
            s.angle = v.angle;
            s.m = v.mod ?? 0.8;
            s.inject = "正常";
          }
          if (l.id === "frequency") {
            s.hz = v.hz;
            s.duty = 50;
          }
          if (l.id === "duty") {
            s.hz = 10000;
            s.duty = v.cells * 12.5;
          }
          open(l.target);
          return;
        }
        case "guess":
          r.pred = +key;
          focus = '[data-a="learn:guess:' + key + '"]';
          break;
        case "verify":
          r.settings = { ...predictions[l.id].change };
          r.tried = r.observed = true;
          focus = ".g-observation";
          break;
        case "reveal":
          r.reveal = true;
          focus = "#g-why";
          break;
        case "reset":
          for (const field of ["pred", "settings", "observed"]) delete r[field];
          focus = ".g-controls button:not([hidden]), .g-controls input";
          break;
        case "why":
          r.why = !r.why;
          focus = '[data-a="learn:why"]';
          break;
        case "quiz":
        case "explain":
          r.shown = true;
          focus = "#g-task";
          break;
        case "reference":
        case "hint":
          if (!r.correct) r.assisted = true;
          if (type === "reference") r.reference = true;
          focus = type === "reference" ? ".g-example" : ".g-hint";
          break;
        case "pick":
          r.pick = +key;
          r.correct = r.pick === l.answer;
          if (!r.correct) r.missed = true;
          focus = ".g-reason";
          break;
        case "pad":
        case "switch":
        case "set": {
          const c = l.controls.find((x) => x.key === key);
          if (!c || !c.values.includes(+arg)) return false;
          (r.settings ??= {})[key] = +arg;
          r.tried = true;
          observe(l, r, values(g));
          focus =
            type === "pad"
              ? '[data-a="learn:pad:' +
                key +
                ":" +
                (c.toggle ? Number(!+arg) : arg) +
                '"]'
              : type === "switch"
                ? '[data-a^="learn:switch:' + key + ':"]'
                : c.toggle
                  ? '[data-a^="learn:set:' + key + ':"]'
                  : '[data-a="learn:set:' + key + ":" + arg + '"]';
          break;
        }
        default:
          return false;
      }
      draw();
      if (!paired) save();
      const node = document.querySelector(focus);
      if (node) {
        if (!node.matches("button")) node.tabIndex = -1;
        node.focus({ preventScroll: true });
        if (focus !== "#g-heading") node.scrollIntoView({ block: "nearest" });
      }
      return false;
    },
  };
}
