const test = require("node:test"),
  assert = require("node:assert/strict"),
  { spawnSync } = require("node:child_process");
test("unregistered journey cannot report PASS", () => {
  const r = spawnSync(process.execPath, ["tests/drive.cjs", "resueme"], {
    encoding: "utf8",
  });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /未知测试/);
  assert.doesNotMatch(r.stdout, /PASS/);
});
test("A slow worker startup does not consume the execution budget", () => {
  const r = spawnSync(
    process.execPath,
    [
      "--require",
      "./tests/slow-start.cjs",
      "-e",
      "require('./compile.cjs')('int run(void){return 1000000 / 8000;}').then(x=>console.log(x.text))",
    ],
    { encoding: "utf8", timeout: 28000 },
  );
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), "返回值 125");
});
