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
  await p.getByRole("heading", { name: "波形实验室", exact: true }).waitFor();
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
  see = async (t) => {
    await p
      .getByText(t, { exact: false })
      .filter({ visible: true })
      .first()
      .waitFor();
    log("observed", t);
  },
  shot = async (name) => {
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
    await see("返回值 100");
    await fill("C 源码", "int run(void){return 240 / 3;}");
    await click("编译运行");
    await see("返回值 80");
    await fill("C 源码", "int run(void){return ;+;}");
    await click("编译运行");
    await see("lesson.c:1");
    await fill("C 源码", "int run(void){while(1){} return 0;}");
    await click("编译运行");
    await see("运行超时");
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
    await see("4 / 4");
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
