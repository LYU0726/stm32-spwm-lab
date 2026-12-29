import { display } from "./demonstrations.mjs";

const frames = {
  wave: ["at", "两轮亮灭慢放，每格代表四分之一秒。", 320],
  code: ["row", "逐行读这一段程序。", 810],
  count: ["at", "看读数是怎样走完 8 步的。", 335],
  sine: ["angle", "把圆上的高度搬到右边。", 135],
  spwm: ["angle", "上面的点越高，下面高电平的时间越长。", 135],
  phase: ["angle", "盯住第 0 格，观察三个点轮流到达。", 135],
  table: ["turn", "沿一圈取 20 段，看看表项如何回到 0。", 165],
};
export function motionControls(l, action, ico) {
  if (!frames[l.id]) return "";
  const title =
    l.id === "wave" ? "播放两轮" : l.id === "code" ? "逐行演示" : "播放一轮";
  return `<div class="exp-run">${action("play", ico("play") + title, "plain", `aria-label="${title}"`)}<small role="status">${frames[l.id][1]}</small></div>`;
}
// The preview only paints frames. It has no access to stored answers.
export function preview(l, v, paint) {
  const root = document.querySelector("#g-demo");
  const run = document.querySelector(".exp-run"),
    btn = run.querySelector("button"),
    label = run.querySelector("small");
  const [key, , delay] = frames[l.id];
  const values = l.controls.find((c) => c.key === key).values;
  const old = btn.innerHTML,
    name = btn.getAttribute("aria-label");
  let i = 0,
    timer;
  btn.innerHTML = "停止演示";
  btn.setAttribute("aria-label", "停止演示");
  function stop(message = "已停止，回到你的设置。") {
    clearTimeout(timer);
    if (!root.isConnected) return;
    btn.innerHTML = old;
    btn.setAttribute("aria-label", name);
    label.textContent = message;
    root.innerHTML = paint();
    delete root.dataset.playing;
    root.removeAttribute("aria-busy");
  }
  root.setAttribute("aria-busy", "true");
  root.dataset.playing = "true";
  label.textContent = "慢放中。下方保留你的设置。";
  function frame() {
    if (!root.isConnected) return;
    if (i === values.length) return stop("播放结束，已回到你的设置。");
    root.innerHTML = display(l.id, { ...v, [key]: values[i++] });
    root.querySelector(".g-reading")?.removeAttribute("aria-live");
    timer = setTimeout(frame, delay);
  }
  frame();
  return stop;
}

export function tapping(l, v, action) {
  const c = l.controls[0];
  const parts = (choices, labels, prefix, active) =>
    `<div class="exp-pad ${l.id}" role="group" aria-label="${prefix}">${choices.map((n, i) => action("pad:" + c.key + ":" + n, labels[i], active(n) ? "lit" : "", `aria-label="${prefix}${labels[i]}${l.id === "duty" ? " 格" : ""}" aria-pressed="${active(n)}"`)).join("")}</div>`;
  if (l.id === "duty" || l.id === "wave") {
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8];
    return parts(
      numbers,
      numbers,
      l.id === "wave" ? "移到第 " : "点亮前 ",
      (n) => (l.id === "wave" ? n === v.at : n <= v.cells),
    );
  }
  if (l.id === "bits") {
    return `<div class="exp-pad bits" role="group" aria-label="拨动二进制位">${l.controls.map(({ key }, i) => action("pad:" + key + ":" + Number(!v[key]), String(8 >> i), v[key] ? "lit" : "", `aria-label="切换数位 ${8 >> i}" aria-pressed="${!!v[key]}"`)).join("")}</div>`;
  }
  if (["sine", "phase", "spwm"].includes(l.id)) {
    const angles =
      l.id === "phase" ? [0, 120, 240, 360] : [0, 90, 180, 270, 360];
    return parts(
      angles,
      angles.map((x) => x + "°"),
      "转到 ",
      (n) => n === v.angle,
    );
  }
  return "";
}
