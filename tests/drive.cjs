const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { spawn } = require("node:child_process"),
  assert = require("node:assert/strict"),
  { chromium } = require("playwright");
const log = (...s) => {
  s = s.map((x) => redact(String(x)));
  console.log(...s);
  fs.appendFileSync(proof + "/run.txt", s.join(" ") + "\n");
};
let dir,
  proof,
  child,
  browser,
  ctx,
  p,
  url,
  errors = [];
async function stop() {
  if (child && child.exitCode === null && child.signalCode === null) {
    let done = new Promise((r) => child.once("exit", r));
    child.kill();
    await done;
  }
}
async function start() {
  child = spawn(process.execPath, ["server.cjs"], {
    env: { ...process.env, PORT: "0", SPWM_HOME: dir },
  });
  child.stderr.on("data", (d) => log(String(d)));
  url = await new Promise((ok, no) => {
    child.stdout.on("data", (d) => {
      if (/^READY /.test(d)) ok(String(d).trim().split(" ")[1]);
    });
    child.once("exit", () => no(Error("server did not start")));
  });
  let h = await (await fetch(url + "/health")).json();
  assert.deepEqual(h, { pid: child.pid, tag: path.basename(dir), version: 1 });
  log("doctor", url, dir, h.pid, browser.version());
  ctx = await contextFor(url);
  p = await ctx.newPage();
  await p.goto(url);
  await p.getByRole("main").getByRole("heading", { level: 1 }).waitFor();
}
const field = (name) => p.getByLabel(name, { exact: true }),
  button = (name) => p.getByRole("button", { name, exact: true }),
  click = async (n) => {
    log("click", n);
    let nav = p
      .getByRole("complementary")
      .getByRole("button", { name: n, exact: true });
    await ((await nav.count()) ? nav : button(n)).click();
  },
  fill = async (n, v) => {
    log("fill", n, "length=" + String(v).length);
    await field(n).fill(String(v));
  },
  see = async (t, timeout) => {
    await p
      .getByText(t, { exact: false })
      .filter({ visible: true })
      .first()
      .waitFor({ timeout });
    log("observed", t);
  },
  shot = async (name) => {
    await p.evaluate(async () => {
      const sources = new Set();
      for (const el of document.querySelectorAll(
        "svg image,.bc-hero,.bc-invite",
      )) {
        const file =
          el.getAttribute("href") ??
          getComputedStyle(el).backgroundImage.match(/^url\("(.+)"\)$/)?.[1];
        if (file) sources.add(file);
      }
      await Promise.all(
        [...sources].map(async (src) => {
          const img = new Image();
          img.src = src;
          await img.decode();
        }),
      );
      await document.fonts.ready;
    });
    await p.screenshot({
      path: proof + "/" + name + ".png",
      fullPage: true,
      mask: [p.getByLabel("配对链接"), p.locator("input[type=password]")],
    });
    fs.writeFileSync(
      proof + "/" + name + ".txt",
      redact(await p.locator("body").ariaSnapshot()),
    );
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "horizontal overflow " + name,
    );
  };

function redact(text) {
  return text.replace(/#[a-f0-9]{40}\b/gi, "#[hidden]");
}
async function contextFor(address, options = {}) {
  const { origin, hostname } = new URL(address);
  assert.equal(hostname, "127.0.0.1");
  const context = await browser.newContext({
    viewport: { width: 1440, height: 940 },
    reducedMotion: "reduce",
    ...options,
  });
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  context.setDefaultTimeout(4500);
  context.on("page", (page) => {
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
  });
  return context;
}
const journeys = {
  async lessonAccess() {
    await click("零基础自学");
    await p.setViewportSize({ width: 320, height: 720 });
    await button("菜单").focus();
    await p.keyboard.press("Enter");
    assert(await button("关闭菜单").isVisible());
    await p.keyboard.press("Escape");
    assert(!(await button("关闭菜单").isVisible()));
    assert(
      await button("菜单").evaluate((el) => el === document.activeElement),
    );
    await click("菜单");
    await click("关闭菜单");
    await shot("phone-compact");
    await click("切换明暗");
    await click("专注模式");
    await click("打开灯塔挑战");
    await click("挑战 5 · 救回短脉冲");
    await shot("compact-beacon");
    await p.keyboard.press("Escape");
    await click("专注模式");
    await click("切换明暗");
    await click("第 2 单元 · 把时间画出来");
    await p
      .getByRole("dialog")
      .getByRole("button", { name: /读开关的时间图/ })
      .click();
    for (const [i, a] of [
      [3, 5],
      [6, 2],
      [4, 8],
    ]) {
      await p.getByRole("slider").fill(String(i));
      await p.getByRole("slider").fill(String(a));
      await click("下一课");
    }
    await click("8 千次");
    await p.getByRole("slider").fill("75");
    await click("10 千次");
    await p.getByRole("slider").fill("74");
    await click("8 千次");
    await p.getByRole("slider").fill("75");
    await see("发现已收录");
    assert.equal(
      await p
        .getByRole("button", { name: /第 2 单元 · 把时间画出来/ })
        .getAttribute("data-complete"),
      "true",
    );
    await click("发现手册");
    await see("已收录 4 / 28");
    await shot("compact-book");
  },
  async beaconJump() {
    await click("零基础自学");
    await click("发现手册");
    await click("修复灯塔");
    await click("挑战 3 · 写入识别码");
    await click("接通 8");
    await see("合计 8");
    await click("关闭 ×");
    await see("已保存");
    await p.reload();
    await click("发现手册");
    await click("修复灯塔");
    await see("合计 8");
    await click("接通 4");
    await click("接通 1");
    await click("检查结果");
    await see("已修复 1 / 6");
    await click("换个条件");
    await click("接通 8");
    await click("接通 2");
    await click("检查结果");
    await see("8 + 2 = 10");
    await click("下一处");
    await see("校准电压表");
  },
  async beacon() {
    await click("零基础自学");
    await click("发现手册");
    await click("修复灯塔");
    await shot("beacon-start");
    await click("检查结果");
    await see("再试");
    await click("移动红笔");
    await click("移动黑笔");
    await click("检查结果");
    await see("已修复 1 / 6");
    await click("下一处");
    await p.setViewportSize({ width: 375, height: 812 });
    for (const i of [1, 2, 5, 6]) await click("切换第 " + i + " 格");
    await shot("beacon-beats");
    await click("检查结果");
    await see("已修复 2 / 6");
    await click("下一处");
    await click("接通 8");
    await click("接通 4");
    await click("接通 1");
    await click("检查结果");
    await see("已修复 3 / 6");
    await click("下一处");
    await click("B 前进 120 度");
    await click("C 前进 120 度");
    await click("C 前进 120 度");
    await click("检查结果");
    await see("已修复 4 / 6");
    await click("下一处");
    await click("来条线索");
    await click("回课里找答案");
    await see("短脉冲去哪了");
    await click("继续修复灯塔");
    await click("每秒 8000 轮");
    await click("等 5 微秒");
    await click("检查结果");
    await see("已修复 5 / 6");
    await click("下一处");
    await click("实验 A");
    await click("实验 C");
    await click("检查结果");
    await see("已修复 6 / 6");
    await see("灯塔亮了");
    await shot("beacon-lit-mobile");
    await click("关闭 ×");
    await see("已保存");
    await p.setViewportSize({ width: 1440, height: 920 });
    await p.reload();
    await click("发现手册");
    await click("修复灯塔");
    await see("已修复 6 / 6");
    await shot("beacon-lit");
    await click("换个条件");
    await see("已修复 6 / 6");
    await see("已保存");
    const state = (await (await fetch(url + "/state")).json()).value;
    assert(state.guide.beacon[0].previous.helped);
    assert.equal(state.guide.beacon[0].helped, false);
    assert.equal(state.guide.beacon[0].variant, 1);
    assert.equal(state.guide.beacon[3].helped, false);
    assert(state.guide.beacon[4].helped);
    assert.equal(state.guide.work.dead?.correct, undefined);
    assert.deepEqual(state.attempts, []);
    assert.deepEqual(state.records, []);
  },
  async allFindings() {
    await click("零基础自学");
    await p.setViewportSize({ width: 375, height: 812 });
    const { lessons } = await import("../public/lessons.mjs");
    // Independent manual solutions, using only visible controls in the lesson.
    const choices = [
      ["合上开关", "拆掉回程线", "接回回程线"],
      ["660 欧", "断开开关"],
      ["黑笔接正极", "红笔接负极"],
      [[3], [5]],
      [[6], [2]],
      [[4], [8]],
      [[75], "8 千次"],
      ["下载器", "芯片", "引脚"],
      ["低 · 0 伏", "高 · 3.3 伏"],
      ["加上 2", "拿走 8", "加上 4", "拿走 1"],
      ["8000", [2], [3]],
      [[63], "先乘"],
      ["每 2 拍记", "每 4 拍记"],
      [[4], [8]],
      [[3], [1]],
      [[90], [180], [270]],
      [[90], [270], [0, 1]],
      ["8 千次", [100], "12 千次"],
      [[120], [240]],
      [[3], [5]],
      ["5 微秒", "8 千次", "12 千次"],
      ["漏掉记录", "查看另一路观察", "指令太短"],
      ["65536 个数", "10 个数"],
      ["8 千次", "12 千次"],
      ["少一条", "参数不符", "发生覆盖"],
      [[0], [0.6], "缺一个点"],
      ["同时改两项", "只改等待"],
      ["一份残缺记录", "假设完成复测"],
    ];
    assert.equal(choices.length, lessons.length);
    for (const [i, steps] of choices.entries()) {
      assert.equal(await p.locator("#g-heading").innerText(), lessons[i].title);
      if ([10, 15, 16, 17, 18].includes(i)) {
        await click(i === 10 ? "逐行演示" : "播放一轮");
        await click("停止演示");
        await see("回到你的设置");
      }
      for (const v of steps) {
        if (typeof v === "string")
          await p
            .getByRole("group", { name: "实验操作", exact: true })
            .getByRole("button", { name: v, exact: true })
            .click();
        else
          await p
            .getByRole("slider")
            .nth(v[1] ?? 0)
            .fill(String(v[0]));
      }
      await see("发现已收录");
      await see("已保存");
      assert.equal(
        await p.locator(".exp-mission").getByText("发现已收录").count(),
        1,
      );
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (i === 18) await shot("angles");
      if (i + 1 < choices.length) await click("下一课");
    }
    await p.reload();
    await click("发现手册");
    await see("已收录 28 / 28");
    await shot("completed-book");
    const state = (await (await fetch(url + "/state")).json()).value;
    assert.equal(
      Object.values(state.guide.work).reduce(
        (t, x) => t + x.findings.length,
        0,
      ),
      63,
    );
    assert.equal(
      Object.values(state.guide.work).filter((x) => x.correct).length,
      0,
    );
    assert.deepEqual(state.records, []);
    assert.deepEqual(state.attempts, []);
    assert.deepEqual(state.answers, []);
  },
  async handsOn() {
    await click("零基础自学");
    await p.setViewportSize({ width: 390, height: 844 });
    await click("点这里合上");
    await see("灯亮了");
    await shot("light-on");
    await click("拆掉这段");
    await see("开关还合着");
    await shot("wire-off");
    await click("接回这段");
    await click("下一课");
    await click("图中电阻");
    await see("电流 5 mA");
    await shot("ohms");
    await click("电路图");
    await see("660 Ω");
    await click("实物模型");
    await click("图中开关");
    await see("电流 0 mA");
    await click("下一课");
    await click("图中黑表笔");
    await see("3.3 − 3.3 = 0 伏");
    await click("图中红表笔");
    await see("0 − 3.3 = -3.3 伏");
    await p.setViewportSize({ width: 1366, height: 768 });
    await shot("meter");
    await click("回看我的操作");
    await click("重看第 1 步");
    await see("3.3 − 3.3 = 0 伏");
    await see("已保存");
    await p.reload();
    await see("3.3 − 3.3 = 0 伏");
    await click("发现手册");
    await see("已收录 3 / 28");
    await click("试着回想");
    await click("翻看发现");
    await click("回想下一条");
    await see("回想 2 / 3");
    await click("关闭 ×");
    await click("第 2 单元 · 把时间画出来");
    await click("04 读开关的时间图 去看看");
    await see("怎样把一盏闪烁的灯画在纸上");
    await click("播放两轮");
    await see("播放结束");
    await see("已保存");
    const g = (await (await fetch(url + "/state")).json()).value.guide;
    assert.equal(g.work.wave?.findings?.length ?? 0, 0);
    await click("下一课");
    await click("点亮前 6 格");
    await see("6 ÷ 8 = 75%");
    await click("点亮前 2 格");
    await see("发现已收录");
    await shot("duty");
  },
  async discover() {
    await click("零基础自学");
    await see("先点亮小灯");
    const changes = async () => {
      await see("已保存");
      return (await (await fetch(url + "/state")).json()).value.guide.work.loop;
    };
    await click("直接看原理");
    await click("灯会熄灭");
    await click("按这个条件试");
    assert.equal((await changes()).findings?.length ?? 0, 0);
    await click("恢复初始条件");
    await click("图中开关");
    await see("灯亮了");
    await see("让灯熄灭");
    await click("电路图");
    await see("圆圈里的叉");
    await click("拆掉回程线");
    await see("开关还合着");
    assert.equal((await changes()).findings.length, 2);
    await p.reload();
    await see("接回下面的线");
    await click("实物模型");
    await button("图中回程线").focus();
    await p.keyboard.press("Enter");
    await see("发现已收录");
    await click("恢复初始条件");
    await click("合上开关");
    const result = await changes();
    assert.deepEqual(result.findings, [
      { on: 1, wire: 1 },
      { on: 1, wire: 0 },
      { on: 1, wire: 1 },
    ]);
    assert.equal(result.correct, undefined);
    await click("发现手册");
    await see("已收录 1 / 28");
    await click("试着回想");
    await see("电池还在");
    await click("翻看发现");
    await see("闭合回路");
    await shot("recall");
    await click("回到实验");
    await click("下一课");
    await see("电压和电流");
    await click("660 欧");
    await click("断开开关");
    await see("发现已收录");
    await click("发现手册");
    await see("已收录 2 / 28");
    await click("关闭 ×");
    await click("自学目录");
    await p
      .getByRole("dialog")
      .getByRole("button", { name: /每轮的时间/ })
      .click();
    await field("每轮高电平占比").fill("75");
    await see("把速度降到");
    await click("8 千次");
    await see("发现已收录");
    await click("发现手册");
    await see("已收录 3 / 28");
    await shot("notebook");
  },
  async guideBackup() {
    await click("零基础自学");
    await click("合上开关");
    await click("我来解释");
    await click("有电池就行");
    await fill("用自己的话讲一遍", "一条完整的路，<回到原点>。");
    await click("第一天怎么学");
    await click("试试第一单元");
    await click("接回断开的线");
    await p.keyboard.press("Escape");
    await click("档案与设置");
    await see("已保存");
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      click("导出备份"),
    ]);
    const data = JSON.parse(fs.readFileSync(await file.path()));
    const old = { ...data.value };
    delete old.guide;
    Object.assign(old, { page: 1, codeTab: 1, notes: "之前的记录" });
    const hash = require("node:crypto")
      .createHash("sha256")
      .update(JSON.stringify(old))
      .digest("hex");
    await field("导入备份").setInputFiles({
      name: "previous.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ format: 1, value: old, hash })),
    });
    await click("确认恢复");
    await see("已保存");
    await p.reload();
    await see("验证函数");
    await click("档案与设置");
    assert.equal(await field("学习笔记").inputValue(), "之前的记录");
    await field("导入备份").setInputFiles(await file.path());
    await click("确认恢复");
    await see("已保存");
    await p.reload();
    await click("零基础自学");
    await see("灯亮了");
    await see("再想一想");
    assert.equal(
      await field("用自己的话讲一遍").inputValue(),
      "一条完整的路，<回到原点>。",
    );
    await click("自学目录");
    await p
      .getByRole("dialog")
      .getByRole("button", { name: /第 1 单元练习/ })
      .click();
    await see("第 2 步");
    await fill("我的答案（伏）", "-3.3");
    await p.keyboard.press("Enter");
    await see("首次完成");
  },
  async deeper() {
    await click("零基础自学");
    const visit = async (name) => {
      await click("自学目录");
      await p.getByRole("dialog").getByRole("button", { name }).click();
    };
    await visit(/电脑怎么知道/);
    await click("跟着程序走一遍");
    await click("走下一步");
    await see("读到第 0 个格子");
    await click("走下一步");
    await click("走下一步");
    await click("走下一步");
    await see("跳出循环");
    await see("合计 6");
    await click("用工坊检查结果");
    await click("编译运行");
    await see("返回值 6", 26000);
    await click("零基础自学");
    await visit(/开关只能/);
    await click("比较两端的指令");
    await click("正半圈");
    await see("两端相差 +1");
    await click("负半圈");
    await see("两端相差 −1");
    await click("两边都高");
    await see("两端相差 0");
    await shot("bridge-difference");
    await visit(/怎样保持错开/);
    await click("用两相算线电压");
    await click("看 60°");
    await see("相差 0.693");
    await click("看 150°");
    await see("相差 0");
    await visit(/短脉冲去哪/);
    await click("看看死区怎样写进芯片");
    await click("算 2 微秒");
    await see("0x88");
    await click("算 5 微秒");
    await see("0xCD");
    await see("360 拍");
    await see("临界 · 剩 0 微秒");
    await shot("encode");
    await click("工程课程");
    await click("12 死区");
    await see("没有开发板");
    await click("先试小任务");
    await see("给了开关指令");
    await click("返回原处");
    await see("工程 12");
  },
  async predict() {
    await click("零基础自学");
    await see("先猜一猜");
    await click("灯还会亮");
    assert.equal(
      await p.getByText("猜想和现象不同", { exact: false }).count(),
      0,
    );
    await click("按这个条件试");
    await see("猜想和现象不同");
    await see("开关还合着");
    await see("闭合回路");
    await click("接回回程线");
    await see("灯亮了");
    await see("上次验证");
    await click("重看刚才的条件");
    await see("开关还合着");
    await click("我来解释");
    await fill("用自己的话讲一遍", "灯泡要有一条完整的路。");
    await field("用自己的话讲一遍").focus();
    await p.keyboard.press("Alt+w");
    await fill("查术语", "GND");
    await click("跟着图学 · 找准电压的起点");
    await click("回到刚才的课");
    assert.equal(
      await p.evaluate(() => document.activeElement.getAttribute("aria-label")),
      "用自己的话讲一遍",
    );
    assert.equal(
      await field("用自己的话讲一遍").inputValue(),
      "灯泡要有一条完整的路。",
    );
    await click("下一课");
    await click("变小");
    await click("按这个条件试");
    await see("和你想的一样");
    await see("电流 5 mA");
    await click("恢复初始条件");
    await see("电流 10 mA");
    await see("已保存");
    await p.reload();
    await see("先猜一猜");
    await shot("predict");
  },
  async draftSafety() {
    await click("研究档案");
    await fill("研究问题", "保持同一个脉冲位置");
    await fill("实验预测", "控制这三个参数");
    const prev = await field("调制比 m").inputValue();
    await click("零基础自学");
    await click("自学目录");
    await p
      .getByRole("dialog")
      .getByRole("button", { name: /短脉冲去哪/ })
      .click();
    await click("8 千次");
    await click("带到三相仿真");
    await click("保留研究设置");
    await click("研究档案");
    assert.equal(await field("调制比 m").inputValue(), prev);
    assert.equal(await field("实验预测").inputValue(), "控制这三个参数");
    assert.equal(await field("研究问题").inputValue(), "保持同一个脉冲位置");
    await click("编程工坊");
    await click("指针与缓冲");
    await p.getByRole("button", { name: /先试一试/ }).click();
    await see("为什么还要先存再传");
    await click("返回原处");
    await click("档案与设置");
    assert.equal(await p.getByRole("button", { name: /先试一试/ }).count(), 0);
  },
  async transfer() {
    await click("零基础自学");
    await click("第一天怎么学");
    await see("不用开发板");
    await see("100～120 分钟");
    await click("试试第一单元");
    await see("门铃");
    await click("换一节电池");
    await see("电源两端");
    await click("回课里看 · 点亮一盏灯");
    await see("有了电池");
    await click("继续刚才的练习");
    await click("接回断开的线");
    await see("第 2 步");
    await fill("我的答案（伏）", "3.3");
    await click("检查这一步");
    await see("红笔");
    await fill("我的答案（伏）", "−3.3");
    await click("检查这一步");
    await see("练习后完成");
    await see("接线改变");
    await click("回到目录");
    await see("建议再练");
    await p.keyboard.press("Escape");
    await see("已保存");
    await p.reload();
    await click("自学目录");
    await see("单元练习 1 / 6");
    const run = async (n) =>
      p
        .getByRole("dialog")
        .getByRole("button", { name: new RegExp("第 " + n + " 单元练习") })
        .click();
    const answer = async (unit, num) => {
      await fill("我的答案（" + unit + "）", num);
      await click("检查这一步");
    };
    await run(2);
    await answer("微秒", " ");
    await see("请填一个数");
    await answer("微秒", "100");
    await see("每秒 4000");
    await click("这一步的提示");
    await see("1 000 000");
    await answer("微秒", "250");
    await answer("微秒", "100");
    await see("练习后完成");
    await click("换组条件再练");
    await see("每秒 2500");
    await answer("微秒", "400");
    await answer("微秒", "120");
    await see("首次完成");
    await shot("unit-timing");
    await click("回到目录");
    await run(3);
    await answer("步", "1200");
    await answer("格", "150");
    await see("首次完成");
    await click("回到目录");
    await run(4);
    await answer("格", "120");
    await answer("格", "300");
    await see("首次完成");
    await click("回到目录");
    await run(5);
    await answer("微秒", "0");
    await click("先查记录，再用同一位置复测");
    await see("首次完成");
    await click("回到目录");
    await run(6);
    await click("只改载波频率");
    await click("只能说明模型中的趋势");
    await see("首次完成");
    await click("回到目录");
    await see("单元练习 6 / 6");
    await shot("unit-index");
    await p.keyboard.press("Escape");
    await see("已保存");
    const s = (await (await fetch(url + "/state")).json()).value;
    assert.equal(s.records.length, 0);
    assert.equal(s.attempts.length, 0);
    assert.equal(s.answers.length, 0);
  },
  async wordHelp() {
    await click("计数追踪");
    await fill("下一 CCR", "2000");
    await click("查词");
    await fill("查术语", "CCR");
    await see("比较值");
    await click("跟着图学 · 决定何时翻转");
    await field("横线高度").fill("3");
    await see("占空比 75%");
    await click("返回原处");
    assert.equal(await field("下一 CCR").inputValue(), "2000");
    await click("零基础自学");
    await click("查词");
    await fill("查术语", "gnd");
    await see("参考点");
    await click("跟着图学 · 找准电压的起点");
    await see("两支表笔");
    await click("回到刚才的课");
    assert.equal(await field("横线高度").inputValue(), "3");
    await click("返回原处");
    await click("查词");
    await fill("查术语", "(这不是词)");
    await see("没有找到");
    await p.keyboard.press("Escape");
    assert.equal(await field("下一 CCR").inputValue(), "2000");
  },
  async readOnPhone() {
    await ctx.close();
    ctx = await contextFor(url, {
      viewport: { width: 360, height: 800 },
      hasTouch: true,
      isMobile: true,
    });
    p = await ctx.newPage();
    await p.goto(url);
    await button("第一天怎么学").tap();
    await shot("two-hours");
    await button("试试第一单元").tap();
    await button("接回断开的线").tap();
    await shot("phone-drill");
    await button("关闭 ×").tap();
    const titles = new Set();
    const expected = [
      1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0,
      1, 0, 1,
    ];
    for (const [i, choice] of expected.entries()) {
      const title = await p.getByRole("heading", { level: 1 }).innerText();
      titles.add(title);
      await p
        .getByRole("heading", { name: "先猜一猜", exact: true })
        .locator("..")
        .getByRole("button")
        .nth(choice)
        .tap();
      await button("按这个条件试").tap();
      await see("和你想的一样");
      await p.getByRole("button", { name: /再深一步/ }).tap();
      const more = p.getByRole("button", {
        name: /跟着程序走一遍|比较两端的指令|用两相算线电压|看看死区怎样写进芯片/,
      });
      if (await more.count()) await more.tap();
      await button("我来解释").tap();
      await field("用自己的话讲一遍").fill("为什么会有这样的结果？");
      await button("对照一种讲法").tap();
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        title,
      );
      if ([0, 10, 18, 20].includes(i)) await shot("phone-open-" + (i + 1));
      if (i !== expected.length - 1) await button("下一课").tap();
    }
    assert.equal(titles.size, 28);
    await see("已保存");
    await p.reload();
    await see("用自己的话讲一遍");
    await button("自学目录").tap();
    await see("动手 28 课");
    await see("答对 0 课");
    log("28 experiments, explanations and notes persisted");
  },
  async guideLayout() {
    await ctx.close();
    ctx = await contextFor(url, {
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    p = await ctx.newPage();
    await p.goto(url);
    await see("为什么灯还没亮");
    await shot("guide-phone");
    await button("合上开关").tap();
    await see("灯亮了");
    await button("自学目录").tap();
    await shot("guide-index");
    const index = p
      .getByRole("dialog")
      .getByRole("button")
      .filter({ hasText: /^\d\d/ });
    const count = await index.count();
    assert(count >= 28);
    await button("关闭 ×").tap();
    const issues = [];
    for (let i = 0; i < count; i++) {
      const title = await p.getByRole("heading", { level: 1 }).innerText();
      for (const width of [390, 820, 1440]) {
        await p.setViewportSize({ width, height: 870 });
        const flaws = await p.evaluate(() => {
          const errors = [];
          if (document.documentElement.scrollWidth > innerWidth)
            errors.push("overflow");
          const graphic = document.querySelector("main svg[role=img]");
          if (!graphic) return ["missing diagram"];
          const b = graphic.getBoundingClientRect(),
            r = [];
          for (const text of graphic.querySelectorAll("text")) {
            const { top, right, left, bottom, height } =
              text.getBoundingClientRect();
            if (
              top < b.top - 1 ||
              bottom > b.bottom + 1 ||
              left < b.left - 1 ||
              right > b.right + 1 ||
              height < 11
            )
              errors.push("cropped or small " + text.textContent);
            for (const q of r)
              if (
                Math.min(right, q.right) - Math.max(left, q.left) > 2 &&
                Math.min(bottom, q.bottom) - Math.max(top, q.top) > 2
              )
                errors.push(
                  "overlap " + text.textContent + " & " + q.textContent,
                );
            r.push(text);
          }
          return errors;
        });
        if (flaws.length) issues.push([width, title, ...flaws]);
        if (
          width === 390 &&
          /开关只能|每轮的时间|小芯片每次|短脉冲|频谱/.test(title)
        )
          await shot("lesson-" + (i + 1));
      }
      if (i === 0 || title.includes("漏记")) {
        await click("切换明暗");
        await shot("theme-" + i);
      }
      await p.setViewportSize({ width: 390, height: 844 });
      if (i < count - 1) await button("下一课").tap();
    }
    log("diagram checks", count * 3, JSON.stringify(issues));
    assert.deepEqual(issues, []);
  },
  async evidenceLesson() {
    await click("研究档案");
    await click("条件矩阵");
    await p.getByRole("button", { name: /先试一试/ }).click();
    await see("一次只改");
    await click("同时改两项");
    await see("无法单独归因");
    await click("我来解释");
    await click("给我一个提示");
    await click("只改死区");
    await see("练习后答对");
    await click("自学目录");
    await p.getByRole("dialog").getByRole("button", { name: /漏记/ }).click();
    await click("漏掉记录");
    await see("证据不足");
    await click("查看另一路观察");
    await see("实际有脉冲");
    await click("指令太短");
    await see("没有形成脉冲");
    await shot("missing");
    await click("自学目录");
    await p.getByRole("dialog").getByRole("button", { name: /频谱/ }).click();
    await field("额外波的幅度").fill("0.6");
    await see("150 赫兹占 0.6");
    await click("缺一个点");
    await see("暂不计算");
    await click("补回采样点");
    await see("150 赫兹占 0.6");
    await click("自学目录");
    await p.getByRole("dialog").getByRole("button", { name: /答辩/ }).click();
    await click("只有仿真");
    await see("只能报告模型");
    await click("去做答辩训练");
    await field("我的回答").waitFor();
    await see("已保存");
    const data = (await (await fetch(url + "/state")).json()).value;
    assert.equal(data.attempts.length, 0);
    assert.equal(data.records.length, 0);
  },
  async whyPulses() {
    await click("学习地图");
    await click("自学目录");
    await p
      .getByRole("dialog")
      .getByRole("button", { name: /圆上的点/ })
      .click();
    await field("转过的角度").fill("90");
    await see("高度 1");
    await click("下一课");
    await field("转过的角度").fill("90");
    await see("90%");
    await field("转过的角度").fill("270");
    await see("10%");
    await click("下一课");
    await see("200 次");
    await click("8 千次");
    await see("每次走 15 格");
    await click("下一课");
    await see("0、1600、800");
    await shot("phase");
    await click("自学目录");
    await p
      .getByRole("dialog")
      .getByRole("button", { name: /脉冲去哪/ })
      .click();
    await click("5 微秒");
    await see("临界");
    await click("12 千次");
    await see("4.167 微秒");
    await see("存在风险");
    await click("8 千次");
    await see("剩 1.25 微秒");
    await click("带到三相仿真");
    assert.equal(await field("载波 (kHz)").inputValue(), "8");
    assert.equal(await field("调制比 m").inputValue(), "0.9");
    assert.equal(await field("死区 (μs)").inputValue(), "5");
    await click("研究档案");
    await click("实验记录");
    assert.equal(
      (await (await fetch(url + "/state")).json()).value.records.length,
      0,
    );
  },
  async guideCode() {
    await click("编程工坊");
    await p.getByRole("button", { name: /先试一试/ }).click();
    await click("8000");
    await field("读到第几行").fill("3");
    await see("交回整数 125");
    await click("去工坊运行这段代码");
    await click("编译运行");
    await see("返回值 125", 26000);
    await fill("C 源码", "int run(void){return 42;}");
    await p.getByRole("button", { name: /先试一试/ }).click();
    await click("去工坊运行这段代码");
    await click("保留我的代码");
    assert.equal(
      await field("C 源码").inputValue(),
      "int run(void){return 42;}",
    );
    await click("工程课程");
    await click("09 单路 SPWM");
    await fill("我的操作、预测和结果", "表项到了尾端");
    await p.getByRole("button", { name: /先试一试/ }).click();
    await see("每次走 12 格");
    await click("返回原处");
    assert.equal(
      await field("我的操作、预测和结果").inputValue(),
      "表项到了尾端",
    );
  },
  async fromSeconds() {
    await click("零基础自学");
    await click("自学目录");
    await p
      .getByRole("dialog")
      .getByRole("button", { name: /一轮里，灯亮了多久/ })
      .click();
    await field("亮几格").fill("6");
    await see("6 ÷ 8 = 75%");
    await click("下一课");
    await field("每秒重复次数").fill("4");
    await see("250 毫秒");
    await click("下一课");
    await field("每轮高电平占比").fill("75");
    await see("75 微秒");
    await click("8 千次");
    await see("93.75 微秒");
    await see("31.25 微秒");
    await shot("ratio");
    await click("带入波形实验室");
    assert.equal(await field("频率 (Hz)").inputValue(), "8000");
    assert.equal(await field("占空比 (%)").inputValue(), "75");
    await see("93.75 μs");
    await click("计数追踪");
    await fill("下一 CCR", "2700");
    await p.getByRole("button", { name: /先试一试/ }).click();
    await see("为什么要乘 2");
    await click("返回原处");
    assert.equal(await field("下一 CCR").inputValue(), "2700");
    await click("学习地图");
    await click("自学目录");
    await p
      .getByRole("dialog")
      .getByRole("button", { name: /每轮的时间/ })
      .click();
    await see("93.75 微秒");
  },
  async firstSteps() {
    await see("为什么灯还没亮");
    assert.equal(await field("频率 (Hz)").count(), 0);
    await shot("first-sight");
    const lever = button("合上开关");
    await lever.focus();
    await p.keyboard.press("Enter");
    await see("灯亮了");
    await click("拆掉回程线");
    await see("开关还合着");
    await click("接回回程线");
    await see("灯亮了");
    await click("我来解释");
    await click("有电池就行");
    await see("拿掉回程线");
    await click("要有一条能走回来的路");
    await see("练习后答对");
    await fill("用自己的话讲一遍", "路断了，电池还在也没法绕一圈。");
    await see("已保存");
    await p.reload();
    await see("练习后答对");
    assert.equal(
      await field("用自己的话讲一遍").inputValue(),
      "路断了，电池还在也没法绕一圈。",
    );
    await click("下一课");
    await see("电压和电流");
    await click("直接进实验室");
    await field("开关预测").waitFor();
    await click("零基础自学");
    await see("电压和电流");
    await click("返回原处");
    await field("开关预测").waitFor();
    await see("已保存");
    await p.reload();
    await field("开关预测").waitFor();
  },
  async navigation() {
    await click("故障复盘");
    await click("学习地图");
    await click("波形实验室");
    await see("为什么测到 5 kHz");
    await click("学习地图");
    await p
      .getByRole("main")
      .getByRole("button", { name: "波形实验室", exact: true })
      .click();
    await field("开关预测").waitFor();
    await click("计数追踪");
    await click("学习地图");
    await click("核对课程证据");
    await click("挑战");
    await field("高电平时间 (μs)").waitFor();
    await click("学习地图");
    await click("PWM 通关清单");
    await click("打开 7");
    await field("下一 CCR").waitFor();
    await click("接线实验台");
    await click("采购清单");
    await click("学习地图");
    await click("核对课程证据");
    await click("硬件");
    await see("引脚模型");
    await click("学习地图");
    await click("PWM 通关清单");
    await click("打开 17");
    await see("选择串口");
    await shot("destination");
  },
  async brokenFrame() {
    await click("研究档案");
    await fill("实验预测", "验证丢失");
    const raw = "V1,10,8,2,18\nBEGIN,1,200";
    await field("导入 V1 帧文件").setInputFiles({
      name: "broken.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(raw),
    });
    await see("异常原帧已保留");
    await see("已保存");
    await p.reload();
    await see("R001 · 异常");
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      click("原始 JSON"),
    ]);
    const r = JSON.parse(fs.readFileSync(await file.path()));
    assert.equal(r.raw, raw);
    assert.equal(r.source, "异常");
    await click("条件矩阵");
    assert(!(await p.getByText("R001").count()));
  },
  async retest() {
    await click("研究档案");
    await fill("实验预测", "初始");
    await fill("死区 (μs)", 3);
    await click("记录仿真");
    await click("重放最新");
    await field("载波定位").fill("50");
    await click("缩短死区复测");
    await fill("实验预测", "条件必须一致");
    await fill("调制比 m", 0.6);
    await click("记录仿真");
    await see("复测需保持");
    await fill("调制比 m", 0.8);
    await click("记录仿真");
    await see("R002");
    await click("重放最新");
    await see("表项 600");
    await click("缩短死区复测");
    await see("已是最短死区");
    await click("实验记录");
    await button("原始 JSON").first().click({ trial: true });
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      button("原始 JSON").first().click(),
    ]);
    const r = JSON.parse(fs.readFileSync(await file.path()));
    assert.equal(r.parent, "R001");
    assert.equal(r.retestIndex, 600);
  },
  async malformed() {
    await click("档案与设置");
    await fill("学习笔记", "保留");
    await see("已保存");
    const [backup] = await Promise.all([
      p.waitForEvent("download"),
      click("导出备份"),
    ]);
    const data = JSON.parse(fs.readFileSync(await backup.path()));
    for (const invalid of [
      { records: [{ id: "R001", source: "实测", b: { rows: [] } }] },
      { route: "不存在" },
      { conflicts: null },
      { boardTab: 10 },
      { guide: { ...data.value.guide, lesson: "invalid" } },
      {
        guide: { ...data.value.guide, work: { units: { settings: { f: 0 } } } },
      },
    ]) {
      const value = { ...data.value, ...invalid },
        hash = require("node:crypto")
          .createHash("sha256")
          .update(JSON.stringify(value))
          .digest("hex");
      await field("导入备份").setInputFiles({
        name: "invalid.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify({ format: 1, value, hash })),
      });
      await see("校验失败");
      assert.equal(await button("确认恢复").count(), 0);
    }
    await p.reload();
    assert.equal(await field("学习笔记").inputValue(), "保留");
  },
  async conflict() {
    await click("档案与设置");
    await fill("学习笔记", "旧文件");
    await see("已保存");
    const [backup] = await Promise.all([
      p.waitForEvent("download"),
      click("导出备份"),
    ]);
    await fill("学习笔记", "待导出的本页");
    await see("已保存");
    await field("导入备份").setInputFiles(await backup.path());
    await see("即将恢复");
    const other = await ctx.newPage();
    await other.goto(url);
    await other.getByLabel("学习笔记", { exact: true }).fill("另一窗口主档");
    await other.getByText("已保存", { exact: true }).waitFor();
    await other.close();
    const conflict = p.waitForResponse(
      (r) => r.url() === url + "/state" && r.status() === 409,
    );
    await click("确认恢复");
    await conflict;
    await see("先导出本页再刷新");
    const expected = errors.findIndex((e) => e.includes("409 (Conflict)"));
    if (expected !== -1)
      log("expected conflict", errors.splice(expected, 1)[0]);
    assert.equal(await field("学习笔记").inputValue(), "待导出的本页");
    const [copy] = await Promise.all([
      p.waitForEvent("download"),
      click("导出备份"),
    ]);
    assert.equal(
      JSON.parse(fs.readFileSync(await copy.path())).value.notes,
      "待导出的本页",
    );
    await p.reload();
    assert.equal(await field("学习笔记").inputValue(), "另一窗口主档");
    await shot("conflict-safe");
  },
  async branch() {
    await click("研究档案");
    async function add(note) {
      await fill("实验预测", note);
      await click("记录仿真");
      await see("已保存");
    }
    await add("第一条");
    await add("第二条");
    await click("档案与设置");
    await click("快照恢复");
    await see("每日与实验快照");
    const entries = () =>
      p.getByRole("dialog").getByRole("button", { name: /^experiment-/ });
    assert.equal(await entries().count(), 2);
    await entries().last().click();
    await see("快照 1 项");
    await click("确认恢复");
    await see("已保存");
    await add("改做的第二条");
    await click("档案与设置");
    await click("快照恢复");
    await see("每日与实验快照");
    assert.equal(await entries().count(), 3);
    await entries().first().click();
    await click("确认恢复");
    await see("已保存");
    await p.reload();
    await see("改做的第二条");
  },
  async crossPreview() {
    await click("档案与设置");
    await fill("学习笔记", "文件甲");
    await see("已保存");
    const [backup] = await Promise.all([
      p.waitForEvent("download"),
      click("导出备份"),
    ]);
    await fill("学习笔记", "版本乙");
    await see("已保存");
    await field("导入备份").setInputFiles(await backup.path());
    await see("即将恢复");
    await click("版本历史");
    await p
      .getByRole("dialog")
      .getByRole("button", { name: /^\d+ · / })
      .first()
      .click();
    await see("版本乙");
    await click("关闭 ×");
    await click("确认恢复");
    await see("已保存");
    await p.reload();
    assert.equal(await field("学习笔记").inputValue(), "文件甲");
  },

  async shortNote() {
    await click("档案与设置");
    await fill("学习笔记", "新版笔记");
    await click("开启配对");
    await see("已保存");
    const link = await field("配对链接").inputValue(),
      peerContext = await contextFor(link),
      peer = await peerContext.newPage();
    try {
      await peer.goto(link);
      const remote = peer.getByLabel("学习笔记", { exact: true });
      await remote.fill("笔记");
      await peer.getByText("已保存", { exact: true }).waitFor();
      await click("接收笔记");
      await button("合入笔记").first().waitFor();
      assert.equal(await button("合入笔记").count(), 1);
      const [note] = await Promise.all([
        peer.waitForEvent("download"),
        peer.getByRole("button", { name: "导出笔记副本" }).click(),
      ]);
      await click("撤销配对");
      await see("已撤销");
      await field("导入备份").setInputFiles(await note.path());
      await see("笔记副本 · 仅供核对");
      await click("只合并笔记");
      assert.equal(await button("合入笔记").count(), 1);
      await click("合入笔记");
      await see("已保存");
      await p.reload();
      assert.equal(await field("学习笔记").inputValue(), "新版笔记\n笔记");
    } finally {
      await peerContext.close();
    }
  },
  async keyboard() {
    await click("计数追踪");
    await button("慢放").press("Enter");
    await see("峰顶转向");
    assert(
      await button("暂停").evaluate((b) => b === document.activeElement),
      "lost pause focus",
    );
    await p.keyboard.press("Space");
    await see("慢放");
    await click("接线实验台");
    await click("虚拟接线");
    const item = p.getByRole("button", { name: /移动 STM32/ });
    const x = await item.boundingBox();
    await item.press("ArrowRight");
    await see("已保存");
    await p.reload();
    assert((await item.boundingBox()).x > x.x);
    await shot("keyboard");
  },

  async assisted() {
    await click("独立挑战");
    await click("查看提示");
    await click("关闭 ×");
    await fill("高电平时间 (μs)", 50);
    await fill("我的解释", "100 微秒乘一半");
    await click("提交挑战");
    await click("提交挑战");
    await see("已保存");
    await p.reload();
    await see("独立计算通过 0 组");
    await click("学习地图");
    await see("待取得独立计算证据");
    await click("波形实验室");
    await click("换题");
    await see("12500 Hz");
  },
  async resume() {
    await fill("开关预测", "闭合后会亮");
    await click("切换开关");
    await see("高电平 · 3.3 V");
    await see("已保存");
    await ctx.close();
    await stop();
    await start();
    assert.equal(await field("开关预测").inputValue(), "闭合后会亮");
    await see("高电平 · 3.3 V");
    await shot("resume");
  },
  async pwm() {
    await click("波形实验室");
    await fill("占空比 (%)", 75);
    await see("75 μs");
    await fill("频率 (Hz)", 12500);
    await see("60 μs");
    await fill("频率 (Hz)", 0);
    await see("频率必须大于 0");
    assert.equal(await p.getByLabel("两个周期的 PWM 仿真波形").count(), 0);
    await fill("频率 (Hz)", 10000);
    await fill("占空比 (%)", 63);
    await see("63 μs");
    await click("专业");
    await click("占空比");
    await click("频率");
    await p.keyboard.press("Escape");
    assert.equal(await field("占空比 (%)").inputValue(), "63");
    await shot("pwm");
    await click("计数追踪");
    await see("10 kHz");
    await click("下一事件");
    await see("预装载");
    await click("注入减半故障");
    await see("5 kHz");
    await click("修复计数周期");
    await click("独立挑战");
    await fill("高电平时间 (μs)", 63);
    await fill("我的解释", "周期乘占空比得到高电平时间");
    await click("提交挑战");
    await see("计算正确");
    await shot("challenge");
  },
  async code() {
    await click("编程工坊");
    await click("编译运行");
    await see("返回值 100", 26000);
    await fill("C 源码", "int run(void){return 240 / 3;}");
    await click("编译运行");
    await see("返回值 80", 26000);
    await fill("C 源码", "int run(void){return ;+;}");
    await click("编译运行");
    await see("lesson.c:1", 26000);
    await fill("C 源码", "int run(void){while(1){} return 0;}");
    await click("编译运行");
    await see("运行超时", 26000);
    await shot("code");
  },
  async board() {
    await click("接线实验台");
    await click("检查接线");
    await see("缺公共地");
    await click("补齐地线");
    await click("检查接线");
    await see("虚拟检查通过");
    await click("识别引脚");
    await click("PA8");
    await see("TIM1_CH1");
    await shot("pins");
    await click("采购清单");
    await see("预算");
    await shot("budget");
  },
  async layout() {
    await click("波形实验室");
    await click("开关与波形");
    await click("复位");
    for (let width of [1440, 820, 390]) {
      await p.setViewportSize({ width, height: 900 });
      await shot("screen" + width);
      const chart = p.getByLabel("两个周期的 PWM 仿真波形");
      const readable = await chart.evaluate((svg) => {
        const area = svg.getBoundingClientRect();
        return [...svg.querySelectorAll("text")].every((t) => {
          const r = t.getBoundingClientRect();
          return (
            r.height >= 10 &&
            r.left >= area.left - 1 &&
            r.right <= area.right + 1 &&
            r.top >= area.top - 1 &&
            r.bottom <= area.bottom + 1
          );
        });
      });
      assert(
        readable,
        "waveform labels clipped or below 10 CSS pixels at " + width,
      );
      await field("拖动占空比").press("ArrowRight");
      await see("51 μs");
      const marker = await chart.locator("circle").first().boundingBox();
      const bounds = await chart.boundingBox();
      await p.mouse.move(
        marker.x + marker.width / 2,
        marker.y + marker.height / 2,
      );
      await p.mouse.down();
      await p.mouse.move(
        bounds.x + (bounds.width * (42 + 60 + 240)) / 815,
        marker.y,
      );
      await p.mouse.up();
      await see("75 μs");
      await click("复位");
    }
  },
  async research() {
    await click("三相仿真");
    await fill("调制比 m", 0.8);
    await fill("相角 (°)", 90);
    await see("90%");
    await shot("sin");
    await click("研究档案");
    await click("记录仿真");
    await see("请先写预测");
    await fill("实验预测", "调制比增大时峰值增大");
    await click("记录仿真");
    await see("R001");
    await see("已保存");
    await p.reload();
    await see("R001");
    await see("实测待验证");
    await shot("research");
    await click("重放 R001");
    await see("表项");
    await shot("replay");
  },
  async firmware() {
    await click("工程课程");
    await click("18 独立联调");
    await click("参考");
    await see("TIM1");
    await see("已编译");
    await shot("firmware");
    await click("研究档案");
    await click("设备接入");
    await click("载入示例批次");
    await see("示例");
    await shot("serial");
  },
  async study() {
    await click("学习地图");
    await fill("今天可用分钟", 30);
    await see("30 / 30 分钟");
    await shot("plan");
    await click("论文工作台");
    await fill("章节正文", "学".repeat(9999));
    await see("9999 / 10000");
    await fill("章节正文", "学".repeat(10000));
    await see("10000 / 10000");
    await click("答辩训练");
    await fill("我的回答", "先检查过捕获");
    await click("提交回答");
    await see("为什么要复测");
    await shot("defense");
  },
  async backup() {
    await click("档案与设置");
    await fill("学习笔记", "断电再接线");
    let [file] = await Promise.all([
      p.waitForEvent("download"),
      click("导出备份"),
    ]);
    await file.saveAs(proof + "/backup.json");
    await fill("学习笔记", "新笔记");
    await field("导入备份").setInputFiles(proof + "/backup.json");
    await click("确认恢复");
    await see("已保存");
    await p.reload();
    assert.equal(await field("学习笔记").inputValue(), "断电再接线");
    await shot("restored");
  },
  async services() {
    await click("档案与设置");
    await click("预览发送");
    await see("没有发送");
    await click("关闭 ×");
    await click("开启配对");
    await see("撤销配对");
    let [host, key] = (await p.getByLabel("配对链接").inputValue()).split("#");
    assert.equal(new URL(host).hostname, "127.0.0.1");
    assert.equal((await fetch(host + "state")).status, 403);
    let paired = await (
      await fetch(host + "state", { headers: { "X-Pair": key } })
    ).json();
    assert(!("records" in paired.value));
    await click("撤销配对");
    await see("已撤销");
    await assert.rejects(fetch(host + "state", { headers: { "X-Pair": key } }));
    log("revoked pairing rejected");
    await shot("services");
  },
  async mobile() {
    await ctx.close();
    ctx = await contextFor(url, {
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    p = await ctx.newPage();
    await p.goto(url);
    for (let width of [390, 820]) {
      await p.setViewportSize({ width, height: 900 });
      for (let [n, name] of [
        "波形实验室",
        "编程工坊",
        "接线实验台",
        "三相仿真",
        "研究档案",
        "工程课程",
        "学习地图",
        "论文工作台",
        "答辩训练",
        "档案与设置",
      ].entries()) {
        await button("菜单").tap();
        await p
          .getByRole("complementary")
          .getByRole("button", { name, exact: true })
          .tap();
        await p.getByRole("heading", { name, exact: true }).waitFor();
        await shot("touch" + width + "-" + n);
        log("touch", width, name);
      }
    }
  },
  async detail() {
    await click("学习地图");
    assert(
      await p
        .getByLabel("科研基地导航")
        .evaluate((svg) =>
          [...svg.querySelectorAll("text")].every(
            (t) =>
              t.getBoundingClientRect().bottom <=
              svg.getBoundingClientRect().bottom,
          ),
        ),
      "map labels cropped",
    );
    await click("零基础起点");
    await see("二进制");
    await click("关闭 ×");
    await click("接线实验台");
    await click("虚拟接线");
    await see("可拖动");
    await click("识别引脚");
    await see("引脚模型");
    await p.getByLabel("实体结构示意").waitFor();
    await field("分解芯片层").check();
    await shot("board3d");
    await click("编程工坊");
    await click("数组与指针");
    await click("移除回绕");
    await see("首次越界");
    await click("恢复回绕");
    await see("2388 → 0");
    await click("波形实验室");
    await click("计数追踪");
    await click("下一事件");
    await p.getByLabel("计数轨迹").waitFor();
    await shot("counter");
  },
  async evidence() {
    await click("接线实验台");
    await click("识别引脚");
    await see("Avandalen");
    await click("工程课程");
    await click("09 单路 SPWM");
    await click("逐项验收");
    await see("20 项");
    await see("缺少证据");
    await click("关闭 ×");
    await click("练习");
    await fill("本课答案", "0");
    await click("核对本课");
    await see("回答正确");
    await shot("course");
    await click("研究档案");
    await click("实验记录");
    await fill("实验预测", "检验临界");
    await click("记录仿真");
    await click("条件矩阵");
    let [book] = await Promise.all([
      p.waitForEvent("download"),
      click("导出 Excel"),
    ]);
    await book.saveAs(proof + "/matrix.xlsx");
    assert(fs.statSync(proof + "/matrix.xlsx").size > 10000);
    await click("档案与设置");
    let [arc] = await Promise.all([
      p.waitForEvent("download"),
      click("导出研究档案"),
    ]);
    await arc.saveAs(proof + "/archive.json");
    assert(
      JSON.parse(fs.readFileSync(proof + "/archive.json")).研究.length >= 1,
    );
    await field("导入备份").setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
    await see("校验失败");
    await shot("damaged");
  },
  async robust() {
    await click("波形实验室");
    await click("开关与波形");
    await fill("占空比 (%)", 0);
    await see("恒定电平");
    await fill("占空比 (%)", 100);
    await see("恒定电平");
    await click("接线实验台");
    await click("虚拟接线");
    await click("复位案例");
    await click("补齐地线");
    for (let [n, t] of [
      ["串.5V", "电平不符"],
      ["下载.供电", "供电冲突"],
      ["板.PA9", "复用冲突"],
    ]) {
      await field("起点").selectOption("板.GND");
      await field("终点").selectOption(n);
      await click("添加接线");
      await click("检查接线");
      await see(t);
      await click("板.GND—" + n + " ×");
    }
    await click("档案与设置");
    await field("画质").selectOption("低");
    await field("主题").selectOption("深色");
    await field("减少动态效果").check();
    await click("应用设置");
    await click("接线实验台");
    await click("识别引脚");
    await click("PB0");
    await see("TIM3_CH3");
    await shot("low");
    await click("三相仿真");
    await click("查表与死区");
    await see("0xCD");
    await click("频谱练习");
    await see("有效值");
    await shot("dft");
    await click("论文工作台");
    for (let i = 1; i <= 10; i++) {
      await fill("文献题名", "测试文献" + i);
      await fill("DOI 或完整出处", "示例" + i);
      await field("已打开原文核对").check();
      if (i === 1 || i === 10) await field("外文文献").check();
      else await field("外文文献").uncheck();
      await click("登记文献");
      if (i === 9) await see("已核文献 9 / 10 · 已核外文 1 / 2");
    }
    await see("已核文献 10 / 10 · 已核外文 2 / 2");
    await fill("文献题名", "测试文献1");
    await fill("DOI 或完整出处", "示例1");
    await click("登记文献");
    await see("出处缺失或重复");
    await shot("references");
  },
  async archive() {
    await click("研究档案");
    await click("设备接入");
    await click("载入示例批次");
    await click("保存示例记录");
    await click("实验记录");
    await see("示例");
    await fill("实验预测", "相减");
    await click("保存理论推导");
    await see("理论");
    await click("条件矩阵");
    await click("选取 11");
    await fill("实验预测", "会出现风险");
    await click("记录仿真");
    await click("重放最新");
    await see("存在风险");
    await see("未定");
    await field("时窗 (μs)").selectOption("1");
    await see("Δt");
    await click("保存游标");
    await see("游标已记录");
    await shot("critical");
    await click("档案与设置");
    await click("快照恢复");
    await see("每日与实验快照");
    await see("实验快照");
    await click("关闭 ×");
    await click("选择移交材料");
    await field("包含论文").uncheck();
    let [file] = await Promise.all([
      p.waitForEvent("download"),
      click("导出所选"),
    ]);
    let archive = JSON.parse(fs.readFileSync(await file.path()));
    assert(!("论文" in archive));
    assert(archive.研究.length > 1);
  },
  async pairing() {
    await click("档案与设置");
    await fill("学习笔记", "电脑笔记");
    await click("开启配对");
    await see("已保存");
    let link = await field("配对链接").inputValue();
    let peerContext = await contextFor(link, {
      viewport: { width: 393, height: 860 },
      hasTouch: true,
    });
    let peer = await peerContext.newPage();
    await peer.goto(link);
    let remote = peer.getByLabel("学习笔记", { exact: true });
    assert.equal(await remote.inputValue(), "电脑笔记");
    await remote.fill("平板");
    await remote.fill("平板笔记");
    await peer.getByText("已保存", { exact: true }).waitFor();
    await click("接收笔记");
    await button("合入笔记").first().waitFor();
    await see("平板笔记");
    assert.equal(await field("学习笔记").inputValue(), "电脑笔记");
    assert.equal(await button("合入笔记").count(), 1);
    await click("合入笔记");
    assert.equal(await field("学习笔记").inputValue(), "电脑笔记\n平板笔记");
    await peer.getByRole("button", { name: "菜单", exact: true }).click();
    await peer.getByRole("button", { name: "零基础自学", exact: true }).click();
    await peer.getByRole("button", { name: "图中开关", exact: true }).click();
    await peer.getByText("灯亮了", { exact: true }).first().waitFor();
    await peer.evaluate(async () => {
      const img = new Image();
      img.src = document.querySelector(".exp-scene image").getAttribute("href");
      await img.decode();
      await Promise.all(Array.from(document.images, (pic) => pic.decode()));
    });
    await click("撤销配对");
    await peerContext.close();
    await see("已保存");
    await p.reload();
    assert.equal(await field("学习笔记").inputValue(), "电脑笔记\n平板笔记");
    await shot("paired");
    await click("答辩训练");
    await field("训练模式").selectOption("质疑");
    await see("反例");
    await fill("我的回答", "死区是为了防止同时导通");
    await click("提交回答");
    await see("12 kHz");
    await click("重新练习");
    await field("训练模式").selectOption("演示");
    await see("现场操作");
    await click("档案与设置");
    await click("版本历史");
    await see("版本差异");
    await click("关闭 ×");
  },
  async guided() {
    await click("编程工坊");
    await click("比较值实训");
    await click("参考实现");
    await click("验证函数");
    await see("4 / 4", 4 * 26000);
    await shot("function");
    await click("波形实验室");
    await click("故障复盘");
    await click("开始故障演练");
    await see("5000 Hz");
    await fill("我的假设", "计数峰值翻倍");
    await click("复测修复");
    await see("10000 Hz");
    await shot("fixed");
    await click("学习地图");
    await click("PWM 通关清单");
    await see("18 个环节");
    await see("待硬件验证");
    await click("关闭 ×");
  },
  async accuracy() {
    await click("三相仿真");
    await click("查表与死区");
    await see("两次量化");
    await see("0.61");
    await field("载波 (kHz)").selectOption("10");
    await fill("载波序号", 199);
    await see("2388");
    await shot("lookup");
    await click("工程课程");
    await click("01 点灯");
    await click("首次烧录向导");
    await click("先查驱动与线序");
    await see("实物仍待验证");
    await click("关闭 ×");
  },
  // journeys
  async files() {
    await click("研究档案");
    await click("设备接入");
    await click("载入示例批次");
    let [raw] = await Promise.all([
      p.waitForEvent("download"),
      click("保存原始帧"),
    ]);
    await click("实验记录");
    await fill("实验预测", "只用于导入复验");
    let sample = fs
      .readFileSync(await raw.path(), "utf8")
      .replace("BEGIN,1,", "BEGIN,2,")
      .replace("END,1", "END,2");
    await field("导入 V1 帧文件").setInputFiles({
      name: "demo.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(sample),
    });
    await see("来源保留为示例");
    await click("重放最新");
    await click("附上当前波形");
    await see("截图已关联");
    await click("档案与设置");
    let [backup] = await Promise.all([
      p.waitForEvent("download"),
      click("导出备份"),
    ]);
    let state = JSON.parse(fs.readFileSync(await backup.path())).value;
    assert(state.figures[state.current].startsWith("data:image/png"));
    await shot("attached");
  },
  async progress() {
    await click("接线实验台");
    await click("电路基础");
    if (await p.getByText("低电平 · 0 V").count()) await click("切换开关");
    await field("电阻 (Ω)").fill("0");
    await see("短路风险");
    await field("电阻 (Ω)").fill("330");
    await see("10 mA");
    await click("切换开关");
    await see("压降 0 V");
    await shot("electric");
    await click("学习地图");
    await fill("今天可用分钟", 30);
    for (let route of [
      "系统学习",
      "开题",
      "实物",
      "实验论文",
      "答辩冲刺",
      "自由探索",
    ]) {
      await field("当前目标").selectOption(route);
      await see("30 / 30 分钟");
    }
    await click("首项延期");
    await click("档案与设置");
    await fill("学习笔记", "回收站复验");
    await click("放入回收站");
    assert.equal(await field("学习笔记").inputValue(), "");
    await click("恢复上条笔记");
    assert.equal(await field("学习笔记").inputValue(), "回收站复验");
    await field("主面板比例").fill("55");
    await click("应用设置");
    await click("波形实验室");
    await click("开关与波形");
    await fill("占空比 (%)", 36);
    await p.keyboard.press("Alt+f");
    assert.equal(await p.getByRole("complementary").count(), 0);
    await p.keyboard.press("Alt+f");
    assert.equal(await field("占空比 (%)").inputValue(), "36");
    await click("论文工作台");
    await fill("图表编号与文件名", "未编号");
    await fill("引用文献编号", "999");
    await fill("引用实验编号", "R999");
    await click("检查章节");
    await see("未找到实验编号");
    await see("文献未登记");
    await see("图表编号格式");
    await shot("paper-review");
    await click("关闭 ×");
  },
  async signals() {
    await click("三相仿真");
    await click("单位圆与三相");
    await fill("调制比 m", 0.8);
    await field("相角 (°)").fill("90");
    await field("比较载波").fill("0");
    await see("10 → +1");
    await field("相角 (°)").fill("270");
    await see("01 → −1");
    await field("比较载波").fill("1");
    await see("00 → 0");
    await click("频谱练习");
    await field("采样点数").fill("199");
    await see("非整周期");
    await field("采样点数").fill("200");
    await see("50 Hz");
    await click("研究档案");
    await click("实验记录");
    await fill("实验预测", "游标重放");
    await field("载波 (kHz)").selectOption("10");
    await fill("调制比 m", 0.8);
    await fill("死区 (μs)", 2);
    await field("故障注入").selectOption("正常");
    await click("记录仿真");
    await click("重放最新");
    await field("载波定位").fill("50");
    for (let w of [20000, 1000, 100, 10, 1]) {
      await field("时窗 (μs)").selectOption(String(w));
      await see("表项 600");
    }
    await fill("游标 A (μs)", 5);
    await fill("游标 B (μs)", 7);
    await click("保存游标");
    await see("已保存");
    await p.reload();
    await see("Δt 2 μs");
    await see("表项 600");
    await shot("cursor");
  },
};
async function main() {
  const requested = process.argv.slice(2);
  const names = Object.keys(journeys);
  if (requested[0] === "list") {
    console.log(names.join(" "));
    return;
  }
  const selected =
    !requested.length || (requested[0] === "all" && requested.length === 1)
      ? names
      : requested;
  for (const n of selected)
    if (n !== "doctor" && !Object.hasOwn(journeys, n))
      throw Error(
        "未知测试 " + n + "，运行 node tests/drive.cjs list 查看可选流程",
      );
  proof = path.resolve(
    "../Proof",
    Date.now() + "-" + (requested.join("-") || "all"),
  );
  fs.mkdirSync(proof, { recursive: true });
  browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const name of selected) {
      dir = fs.mkdtempSync(path.join(os.tmpdir(), "spwm-"));
      errors = [];
      p = null;
      ctx = null;
      try {
        log("BEGIN", name);
        await start();
        if (name === selected[0]) await shot("start");
        if (
          !["firstSteps", "readOnPhone", "guideLayout", "doctor"].includes(name)
        ) {
          await click("直接进实验室");
          await p
            .getByRole("heading", { name: "波形实验室", exact: true })
            .waitFor();
          await see("已保存");
        }
        if (name !== "doctor") await journeys[name]();
        await ctx.close();
        assert.deepEqual(errors, []);
        log("PASS", name);
      } catch (e) {
        log("FAIL", name, String(e), errors);
        if (p && !p.isClosed())
          await shot("failed-" + name).catch((err) =>
            log("capture failed", err.message),
          );
        process.exitCode = 1;
      } finally {
        await ctx?.close();
        await stop();
        fs.rmSync(dir, { recursive: true, force: true });
        log("cleanup", !fs.existsSync(dir));
      }
    }
    log(
      process.exitCode ? "FAILED" : "PASS",
      requested.join(" ") || "all",
      "count",
      selected.length,
      "proof",
      proof,
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(redact(String(e)));
  process.exitCode = 1;
});
