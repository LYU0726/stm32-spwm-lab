const { execFileSync } = require("node:child_process"),
  fs = require("fs");
process.chdir(__dirname);
const run = (...a) =>
  execFileSync("../runtime/zig.exe", a, {
    windowsHide: true,
    stdio: "inherit",
  });
fs.writeFileSync(
  "lut.h",
  "static const short sine[2400]={" +
    Array.from({ length: 2400 }, (_, i) =>
      Math.round(10000 * Math.sin((i * Math.PI) / 1200)),
    ).join(",") +
    "};\n",
);
for (let stage = 1; stage <= 18; stage++)
  for (let mode = 0; mode < 4; mode++) {
    let path = "p" + stage + "-" + mode;
    let params =
      "#define STAGE " +
      stage +
      "\n#define BLINK " +
      [500, 250, 750, 500][mode] +
      "\n#define DUTY " +
      [50, 25, 63, 75][mode] +
      "\n#define AMP " +
      [6, 4, 9, 8][mode] +
      "\n";
    fs.writeFileSync(path + ".c", params + '#include "lab.c"\n');
    run(
      "clang",
      "--target=arm-none-eabi",
      "-mcpu=cortex-m3",
      "-mthumb",
      "-ffreestanding",
      "-nostdinc",
      "-Oz",
      "-Wall",
      "-Werror",
      "-c",
      path + ".c",
      "-o",
      path + ".o",
    );
    for (let bin of [false, true])
      run(
        "ld.lld",
        "-T",
        "f103.ld",
        path + ".o",
        "-o",
        path + (bin ? ".bin" : ".elf"),
        ...(bin ? ["--oformat=binary"] : []),
      );
    fs.unlinkSync(path + ".o");
    console.log(path, "OK");
  }
