import test from "node:test";
import assert from "node:assert/strict";
import {
  pages,
  locate,
  checks,
  milestones,
  routes,
  learningPlan,
  validLocation,
} from "../public/navigation.mjs";
test("archived page numbers and all six learning routes", () => {
  const keys =
    "wave program board sim research course study thesis defense settings".split(
      " ",
    );
  assert.equal(pages.length, 10);
  keys.forEach((name, id) => {
    assert.equal(locate(name).page, id);
    assert(validLocation({ route: "系统学习", level: 1, page: id }));
  });
  assert.equal(Object.keys(routes).length, 6);
  for (const route of Object.values(routes))
    for (const target of route) assert(keys.includes(target));
});
test("all 20 criteria and 18 PWM destinations override stale tabs", () => {
  const assertList = (entries, targets) => {
    assert.equal(entries.length, targets.length);
    entries.forEach(({ target }, index) => {
      const value = locate(target),
        { page, field } = pages[value.page];
      const result = Object.assign(
        {
          tab: 99,
          codeTab: 99,
          boardTab: 99,
          researchTab: 99,
          mode: 99,
          model: 99,
        },
        value,
      );
      assert.equal(
        page + "." + (field ? result[field] : 0),
        targets[index],
        target,
      );
    });
  };
  assertList(
    checks,
    "5.0 2.3 0.0 0.0 5.0 0.0 3.0 0.1 3.1 3.0 2.1 1.0 1.0 5.0 0.3 2.0 0.2 0.2 8.0 5.3".split(
      " ",
    ),
  );
  assertList(
    milestones,
    "0.0 0.0 0.0 0.0 0.2 0.0 0.1 0.1 1.2 1.1 2.1 2.0 0.2 0.3 0.3 0.3 4.3 9.0".split(
      " ",
    ),
  );
});
test("device, deadline, practice and deferral change the first destination", () => {
  const now = new Date("2026-12-27T12:00:00"),
    s = { route: "实物", deadline: "2027-01-08", attempts: [] };
  const first = () => learningPlan(s, now).targets[0];
  assert.equal(first(), "board");
  s.hardware = true;
  assert.equal(first(), "course");
  s.route = "开题";
  assert.equal(first(), "sim");
  s.deadline = "2026-12-28";
  assert.equal(first(), "thesis");
  s.attempts = [{ at: +now, ok: false }];
  assert.equal(first(), "wave");
  s.defer = true;
  assert.equal(first(), "thesis");
});
