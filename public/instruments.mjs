import { display } from "./demonstrations.mjs";
const alt = {
  loop: "左边是电池，上方是开关，右边是灯泡，下方是回程线。",
  ohm: "左边是电源，上方是开关，右边是可更换的电阻。",
  ground: "左边是电源，右边是电压表。点表笔切换接触的电极。",
};
const keys = {
  loop: "长短线代表电池，圆圈里的叉代表灯，短杆代表开关。",
  ohm: "右侧折线代表电阻，Ω 读作欧，是电阻的单位。",
  ground:
    "红线和白线分别代表红、黑表笔。读数等于红笔所在点的电压减去黑笔所在点的电压。",
};
export const physical = (id) => Object.hasOwn(alt, id);
export function instrument(id, v, r, model, action, ico) {
  const step = r.findings?.length ?? 0;
  const lever = "switch:on:" + Number(!v.on),
    wire = "switch:wire:" + Number(!v.wire);
  const hot = (event, title, pos, pressed, tip = "") =>
    action(
      event,
      "",
      "exp-object exp-" + pos,
      `aria-label="${title}" ${pressed === undefined ? "" : 'aria-pressed="' + pressed + '"'} title="${tip || title}"`,
    );
  const spot = (event, label, position) =>
    action(event, ico("hand") + label, "exp-spot " + position);
  const scene = (
    file,
    description,
    buttons,
    readout = "",
  ) => `<div class="exp-scene">
    <svg viewBox="0 0 1400 784" role="img" aria-label="${alt[id]}${description}"><image href="assets/images/${file}.jpg" width="1400" height="784" preserveAspectRatio="none"></image></svg>
    ${readout}${buttons}</div>`;
  const toggle = () =>
    hot(lever, "图中开关", "lever", !!v.on, v.on ? "断开开关" : "合上开关");
  function device(msg) {
    if (id === "loop") {
      const needWire = !v.wire && (!step || step === 2 || v.on);
      const mark = needWire
        ? spot(wire, "接回这段", "return")
        : !v.on
          ? spot(lever, "点这里合上", "switch")
          : spot(wire, "拆掉这段", "return");
      return scene(
        "loop-" + v.on + v.wire,
        msg,
        toggle() +
          hot(
            wire,
            "图中回程线",
            "wire",
            !!v.wire,
            v.wire ? "拆掉回程线" : "接回回程线",
          ) +
          (step < 3 ? mark : ""),
      );
    }
    if (id === "ohm") {
      const next = v.r === 990 ? 330 : v.r + 330,
        event = "switch:r:" + next;
      return scene(
        "r" + v.on,
        msg,
        toggle() +
          hot(
            event,
            "图中电阻",
            "resistor",
            undefined,
            "换成 " + next + " 欧",
          ) +
          (step < 2
            ? v.r !== 660
              ? spot(event, "点这里换电阻", "resist")
              : step === v.on
                ? spot(lever, v.on ? "点这里断开" : "点这里合上", "switch")
                : ""
            : ""),
        `<span class="exp-ohms">${v.r} Ω</span><span class="exp-source">电源 3.3 V</span>`,
      );
    }
    const red = v.red ? "正" : "负",
      black = v.black ? "正" : "负",
      same = v.red === v.black;
    return scene(
      "m" + v.red + v.black,
      "红笔接" + red + "极，黑笔接" + black + "极。",
      hot(
        "switch:red:" + Number(!v.red),
        "图中红表笔",
        "probe-red " + (v.red ? "above" : "below") + (same ? " both" : ""),
        undefined,
        "红笔接" + (v.red ? "负" : "正") + "极",
      ) +
        hot(
          "switch:black:" + Number(!v.black),
          "图中黑表笔",
          "probe-black " +
            (v.black ? "above" : "below") +
            (same ? " both" : ""),
          undefined,
          "黑笔接" + (v.black ? "负" : "正") + "极",
        ),
      `<span class="exp-volts">${(v.red - v.black) * 3.3} V</span>`,
    );
  }
  return `<div class="exp-views">
      <div role="group" aria-label="电路视图">${action("view:1", "实物模型", "", "aria-pressed=" + model)}${action("view:0", "电路图", "", "aria-pressed=" + !model)}</div>
      <span>${ico("flask-conical")} 模拟实验</span></div>
      ${display(id, v, model ? device : null)}${model ? "" : '<p class="exp-key">' + keys[id] + "</p>"}`;
}
