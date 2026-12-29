const { execFile } = require("node:child_process"),
  { promisify } = require("node:util"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { Worker } = require("node:worker_threads");
const zig = path.join(__dirname, "runtime/zig.exe");
let busy = false;
module.exports = async (code) => {
  if (busy) return { text: "编译器正在使用，请稍后再试" };
  if (
    typeof code !== "string" ||
    code.length > 6000 ||
    /[^a-zA-Z0-9_+\-*\/%&|=!<>^~(){}\[\].,;?: \r\n\t]|\b(?:asm|__\w*|_Pragma|_BitInt)\b/.test(
      code,
    )
  )
    return {
      text: "只支持纯计算 C 子集，禁用预处理、汇编、字符串、扩展和外部资源。最多 6000 字符。",
    };
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "c-lab-"));
  busy = true;
  try {
    fs.writeFileSync(path.join(cwd, "lesson.c"), code + "\n");
    const run = (args) =>
      promisify(execFile)(zig, args, {
        cwd,
        windowsHide: true,
        timeout: 6000,
        maxBuffer: 16384,
      });
    await run([
      "clang",
      "--target=wasm32",
      "-std=c11",
      "-pedantic-errors",
      "-Werror",
      "-O0",
      "-nostdinc",
      "-ffreestanding",
      "-ftrapv",
      "-fsyntax-only",
      "lesson.c",
    ]);
    await run([
      "clang",
      "--target=wasm32",
      "-std=c11",
      "-O0",
      "-nostdinc",
      "-ffreestanding",
      "-ftrapv",
      "-c",
      "lesson.c",
      "-o",
      "lesson.o",
    ]);
    await run([
      "wasm-ld",
      "--no-entry",
      "--export=run",
      "--max-memory=1048576",
      "lesson.o",
      "-o",
      "app.wasm",
    ]);
    const worker = new Worker(
      `const {parentPort,workerData}=require("node:worker_threads");
        WebAssembly.instantiate(workerData,{}).then(({instance})=>{
          parentPort.once("message",()=>{
            try { parentPort.postMessage("返回值 "+instance.exports.run()); }
            catch(e) { parentPort.postMessage("运行异常 "+e.message); }
          });
          parentPort.postMessage("ready");
        }).catch(e=>parentPort.postMessage("运行异常 "+e.message));`,
      {
        eval: true,
        workerData: fs.readFileSync(path.join(cwd, "app.wasm")),
        resourceLimits: { maxOldGenerationSizeMb: 16 },
      },
    );
    // Start the execution budget only when the worker is ready for run().
    const text = await new Promise((resolve) => {
      const finish = (result) => {
        clearTimeout(timer);
        resolve(result);
      };
      let timer = setTimeout(
        () => finish("运行环境启动超时，请稍后重试。"),
        6000,
      );
      worker.once("error", () => finish("运行失败"));
      worker.once("message", (message) => {
        if (message !== "ready") return finish(message);
        clearTimeout(timer);
        timer = setTimeout(
          () => finish("运行超时，已停止。请检查循环的退出条件。"),
          700,
        );
        worker.once("message", finish);
        worker.postMessage("start");
      });
    });
    await worker.terminate();
    return { text };
  } catch (e) {
    return {
      text:
        e.stderr?.slice(0, 2000) || "编译失败或超时，检查函数名 run 和资源上限",
    };
  } finally {
    busy = false;
    fs.rmSync(cwd, { force: true, recursive: true });
  }
};
