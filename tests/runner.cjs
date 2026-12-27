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
