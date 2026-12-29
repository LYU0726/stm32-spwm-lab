import test from "node:test";
import assert from "node:assert/strict";
import { chapters, lessons, tasks } from "../public/lessons.mjs";
import { predictions } from "../public/predictions.mjs";
import { units, grade } from "../public/practice.mjs";
import { newGuide, validGuide, related } from "../public/guide.mjs";
import { display } from "../public/demonstrations.mjs";
import { locate, pages } from "../public/navigation.mjs";
import { searchWords } from "../public/words.mjs";
const ids = new Set(lessons.map((l) => l.id));
test("A notebook entry needs ordered observations made at valid instrument settings", () => {
  const g = newGuide(true);
  const lit = { on: 1, wire: 1 },
    gap = { on: 1, wire: 0 };
  const agrees = (findings, tried = true) =>
    !!validGuide({ ...g, work: { loop: { tried, findings } } });
  assert(agrees([lit, gap, lit]));
  assert(agrees([lit]));
  for (const bad of [
    [gap],
    [lit, lit],
    [lit, gap, lit, lit],
    [{ on: 1 }],
    [{ ...lit, x: 0 }],
    [null],
    [[1, 1]],
    [{ ...lit, on: 2 }],
    "3",
  ])
    assert.equal(agrees(bad), false, JSON.stringify(bad));
  assert.equal(agrees([lit], false), false);
  assert(
    !validGuide({
      ...g,
      work: { dead: { tried: true, findings: [{ f: 8, wait: 5 }] } },
    }),
  );
});
function* settings(controls, v = {}) {
  if (!controls.length) {
    yield v;
    return;
  }
  const [c, ...tail] = controls;
  for (const n of c.values) yield* settings(tail, { ...v, [c.key]: n });
}
test("Every lesson is reachable, including from the glossary, and opens a real lab destination", () => {
  assert.equal(ids.size, lessons.length);
  assert.equal(units.length, chapters.length);
  assert.equal(tasks.length, 18);
  const links = [...tasks, ...searchWords("").map((d) => d[2])];
  for (const p of pages)
    for (const name of p.tabs ?? [p.key]) {
      const target = related({ ...locate(name), stage: 0 });
      if (target) links.push(target);
    }
  for (const id of links) assert(ids.has(id), id);
  for (const l of lessons) {
    assert.doesNotThrow(() => locate(l.target));
    assert(l.options[l.answer]);
    assert.equal(l.options.length, new Set(l.options.map((o) => o[0])).size);
    assert(l.options.every((o) => o[1]?.length > 4));
    assert(chapters[l.chapter]);
  }
});
test("All control combinations and prediction presets stay renderable and survive a backup round trip", () => {
  for (const l of lessons) {
    const p = predictions[l.id];
    assert(p.choices[p.right] && p.observe);
    const g = newGuide(true);
    g.lesson = l.id;
    for (const v of [
      l.initial,
      { ...l.initial, ...p.change },
      ...settings(l.controls),
    ]) {
      g.work[l.id] = {
        settings: v,
        tried: true,
        pred: p.right,
        observed: true,
      };
      assert(
        validGuide(JSON.parse(JSON.stringify(g))),
        l.id + JSON.stringify(v),
      );
      const markup = display(l.id, v);
      assert.match(markup, /role="img"/);
      assert.doesNotMatch(markup, /NaN|undefined|Infinity|width="-|height="-/);
    }
  }
});
test("Reading in microseconds uses the high part, accurate to display precision for each duty and speed", () => {
  for (const f of [8, 10, 12])
    for (let d = 0; d <= 100; d++) {
      const fig = display("units", { f, d });
      const high = +fig.match(/<strong>高 ([\d.]+) 微秒<\/strong>/)?.[1];
      const low = +fig.match(/低 ([\d.]+) 微秒/)?.[1];
      assert(Math.abs(high - (d * 10) / f) < 0.00051, fig);
      assert(Math.abs(high + low - 1000 / f) < 0.001);
    }
});
test("Phase offsets and the ideal dead-time limit use the same reference for all three carrier choices", () => {
  for (let angle = 0; angle <= 360; angle += 15) {
    const a = ((angle * 20) / 3) % 2400;
    assert(
      display("phase", { angle }).includes(
        [a, (a + 1600) % 2400, (a + 800) % 2400].join("、"),
      ),
    );
  }
  for (const f of [8, 10, 12])
    for (let wait = 2; wait <= 5; wait++) {
      const width = (1000000 / (f * 1000)) * 0.05;
      const fig = display("dead", { f, wait });
      assert(
        fig.includes(
          width === wait ? "临界" : width < wait ? "存在风险" : "有余量",
        ),
      );
      assert(
        Math.abs(
          +fig.match(/剩 ([\d.]+) 微秒/)[1] - Math.max(0, width - wait),
        ) < 0.00051,
      );
    }
});
test("All twelve changes of context accept only the expected value or explanation", () => {
  const keys = [
    [
      [2, -3.3],
      [0, 0],
    ],
    [
      [250, 100],
      [400, 120],
    ],
    [
      [1200, 150],
      [1600, 600],
    ],
    [
      [120, 300],
      [200, 120],
    ],
    [
      [0, 1],
      [2, 1],
    ],
    [
      [0, 1],
      [2, 0],
    ],
  ];
  for (const [unit, pair] of units.entries()) {
    assert.notEqual(pair[0].situation, pair[1].situation);
    for (const [variant, t] of pair.entries())
      for (const [i, s] of t.steps.entries()) {
        assert(ids.has(s.lesson));
        const expected = keys[unit][variant][i];
        assert.equal(grade(s, String(expected)).ok, true, t.title);
        for (const bad of [
          "",
          " ",
          "3ms",
          "0x0",
          "1e3",
          "0.0001",
          String(expected + 1),
        ])
          assert(!grade(s, bad).ok, t.title);
      }
  }
  assert(grade(units[0][0].steps[1], "－３．３").ok);
});
test("Older archives still load. Impossible progress, damaged drafts and out-of-range inputs fail validation", () => {
  assert(validGuide(undefined));
  const g = newGuide(true);
  assert(
    validGuide({
      ...g,
      drills: {
        1: {
          variant: 1,
          step: 1,
          results: [false],
          hint: false,
          helped: false,
        },
      },
      revisit: 1,
    }),
  );
  for (const broken of [
    { lesson: "gone" },
    { visited: ["ghost"] },
    { work: { loop: { settings: { on: 7 } } } },
    { work: { loop: { oral: [] } } },
    { work: { dead: { correct: true, pick: 0 } } },
    { work: { wave: { observed: true } } },
    { work: { code: { oral: "x".repeat(3001) } } },
    { work: { loop: { pick: 0, correct: false, missed: false } } },
    { work: { phase: { pred: 3 } } },
    {
      drills: {
        0: { step: 2, variant: 0, results: [], helped: false, hint: false },
      },
    },
    {
      drills: {
        1: {
          step: 0,
          variant: 0,
          results: [true, true],
          hint: false,
          helped: false,
        },
      },
    },
    {
      drills: {
        2: { step: 1, variant: 0, results: [], hint: false, helped: false },
      },
      revisit: 4,
    },
  ])
    assert.equal(
      !!validGuide({ ...g, ...broken }),
      false,
      JSON.stringify(broken),
    );
});
test("Restore rejects a beacon result without a matching circuit, elapsed time or valid experiment", () => {
  const g = newGuide(true);
  for (const beacon of [
    { 0: { variant: 0, values: [0, 1], solved: true, helped: false } },
    { 1: { variant: 0, values: [], solved: true, helped: false } },
    { 2: { variant: 0, values: [9], solved: false, helped: false } },
    { 4: { variant: 0, values: [10, 5], solved: true, helped: false } },
    { 5: { variant: 0, values: [1, 1], solved: true, helped: false } },
    { 6: {} },
    null,
    [],
    false,
  ])
    assert.equal(!!validGuide({ ...g, beacon }), false, JSON.stringify(beacon));
});
test("Every lighthouse puzzle accepts the right configuration, independently of hints and order", async () => {
  const { missions, move, freshMission, repaired } =
    await import("../public/beacon.mjs");
  const answers = [
    [
      [1, 0],
      [0, 1],
    ],
    [
      [1, 1, 0, 0, 1, 1, 0, 0],
      [1, 1, 1, 0, 1, 1, 1, 0],
    ],
    [
      [1, 1, 0, 1],
      [1, 0, 1, 0],
    ],
    [
      [120, 240],
      [240, 120],
    ],
    [
      [8, 5],
      [10, 4],
    ],
    [
      [1, 0, 1, 0],
      [0, 1, 0, 1],
    ],
  ];
  for (const [k, m] of missions.entries()) {
    let r = freshMission(k);
    for (const [b, answer] of answers[k].entries()) {
      assert(!m.pass(r.values, b));
      assert(m.pass(answer, b));
      for (const [i, xs] of m.ranges.entries()) {
        for (const x of xs.filter((x) => x !== answer[i])) {
          const wrong = answer.slice();
          wrong[i] = x;
          assert(!m.pass(wrong, b));
        }
      }
      r = move(k, r, "hint");
      r.values = answer;
      r = move(k, r, "check");
      assert(r.solved && r.helped);
      assert(validGuide({ ...newGuide(), beacon: { [k]: r } }));
      r = move(k, r, "again");
      assert(!r.helped && !r.solved && r.previous.solved);
      assert.equal(repaired({ beacon: { [k]: r } }), 1);
    }
  }
});
