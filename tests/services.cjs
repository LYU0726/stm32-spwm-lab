const test = require("node:test"),
  assert = require("node:assert/strict"),
  http = require("node:http");
test("optional AI: approval, local stub, failure and delete", async (t) => {
  const service = require("../service.cjs");
  let hits = 0,
    stub = http.createServer(async (req, res) => {
      hits++;
      let body = "";
      for await (let c of req) body += c;
      assert(!body.includes("private-notes"));
      if (req.url === "/bad") {
        res.writeHead(401);
        res.end();
        return;
      }
      if (req.url === "/slow") return;
      res.end(JSON.stringify({ choices: [{ message: { content: "ok" } }] }));
    });
  await new Promise((r) => stub.listen(0, "127.0.0.1", r));
  t.after(() => {
    stub.closeAllConnections();
    stub.close();
  });
  let address = "http://127.0.0.1:" + stub.address().port;
  let opt = { name: "test", key: "test-only", model: "t", url: address };
  await service("store", opt);
  assert.equal(hits, 0);
  await assert.rejects(service("ask", { name: "test" }));
  let req = {
    name: "test",
    allow: true,
    text: "hello",
    notes: "private-notes",
  };
  assert.equal((await service("ask", req)).text, "ok");
  assert.equal(hits, 1);
  for (let p of ["/bad", "/slow"]) {
    await service("store", { ...opt, url: address + p });
    await assert.rejects(service("ask", req));
  }
  assert(!JSON.stringify(await service("list", {})).includes(opt.key));
  await service("remove", opt);
  await assert.rejects(service("ask", req));
});
