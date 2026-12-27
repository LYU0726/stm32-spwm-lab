const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { execFileSync } = require("node:child_process");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "spwm-proof-"));
try {
  let c = path.join(temp, "test.c"),
    o = path.join(temp, "test.o"),
    bin = path.join(temp, "test.wasm");
  fs.writeFileSync(
    c,
    '#include "p18-3.c"\nunsigned compare(unsigned p,unsigned f,unsigned m){arr=36000/f;amp=m;return value(p);}\n',
  );
  let run = (...args) =>
    execFileSync("runtime/zig.exe", args, {
      stdio: "inherit",
      windowsHide: true,
    });
  run(
    "clang",
    "--target=wasm32",
    "-nostdinc",
    "-ffreestanding",
    "-Ifirmware",
    "-ffunction-sections",
    "-O1",
    "-c",
    c,
    "-o",
    o,
  );
  run("wasm-ld", "--no-entry", "--export=compare", o, "-o", bin);
  let { compare } = new WebAssembly.Instance(
    new WebAssembly.Module(fs.readFileSync(bin)),
  ).exports;
  for (let f of [8, 10, 12])
    for (let m of [4, 6, 8, 9]) {
      let max = 0,
        count = 0;
      for (let j = 0; j < f * 20; j++)
        for (let phase of [0, 1, 2]) {
          let expected =
            ((36000 / f) *
              (1 +
                (m / 10) *
                  Math.sin(2 * Math.PI * (j / (f * 20) - phase / 3)))) /
            2;
          let actual = compare(
            (2400 * j) / (f * 20) + [0, 1600, 800][phase],
            f,
            m,
          );
          max = Math.max(max, Math.abs(expected - actual));
          count++;
        }
      assert(max < 0.61);
      console.log(
        f,
        "kHz m",
        m / 10,
        "verified samples",
        count,
        "max tick error",
        max,
      );
    }
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
