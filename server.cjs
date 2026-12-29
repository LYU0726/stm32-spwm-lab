const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  http = require("node:http"),
  { DatabaseSync } = require("node:sqlite");
const home =
  process.env.SPWM_HOME || path.join(process.env.LOCALAPPDATA, "LightTraceLab");
fs.mkdirSync(home, { recursive: true });
const db = new DatabaseSync(path.join(home, "study.db"));
db.exec(
  "CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY,stamp TEXT, body TEXT)",
);
const current = () =>
  db.prepare("select * from history order by id desc limit 1").get() || {
    id: 0,
    body: "{}",
  };
function snapshot(tag) {
  let row = current();
  if (row.id) {
    let name = path.join(home, tag + ".json");
    if (!fs.existsSync(name)) fs.writeFileSync(name, row.body);
  }
}
snapshot("day-" + new Date().toISOString().slice(0, 10));
const read = async (r) => {
  let b = [],
    size = 0;
  for await (let d of r) {
    if ((size += d.length) > 32000000) throw Error("档案超过 32 MB");
    b.push(d);
  }
  return JSON.parse(Buffer.concat(b).toString());
};
const types = {
  html: "text/html",
  js: "text/javascript",
  mjs: "text/javascript",
  css: "text/css",
  json: "application/json",
  jpg: "image/jpeg",
  svg: "image/svg+xml",
  png: "image/png",
};
let pairing,
  link = "",
  token = "";
const inbox = new Map();
async function pair(enable) {
  if (pairing) {
    pairing.closeAllConnections();
    pairing.close();
    pairing = null;
    link = token = "";
  }
  if (enable) {
    let ip = process.env.SPWM_HOME
      ? "127.0.0.1"
      : Object.values(os.networkInterfaces())
          .flat()
          .find(
            (x) =>
              x.family === "IPv4" &&
              /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address),
          )?.address;
    if (!ip) throw Error("没有可用的私有网络，请改用手动备份");
    token = require("crypto").randomBytes(20).toString("hex");
    pairing = http.createServer(serve);
    await new Promise((ok, no) => pairing.once("error", no).listen(0, ip, ok));
    link = "http://" + ip + ":" + pairing.address().port + "/#" + token;
  }
  return { link };
}
async function serve(r, res) {
  const out = (data, status = 200) => {
    res.writeHead(status, {
      "Content-Type": "application/json;charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  };
  try {
    let remote = r.socket.server !== server;
    if (
      r.headers.host !==
        (remote ? link.split("/")[2] : "127.0.0.1:" + server.address().port) ||
      (r.headers.origin && r.headers.origin !== "http://" + r.headers.host) ||
      r.headers["sec-fetch-site"] === "cross-site"
    )
      return out({ error: "只允许本机访问" }, 403);
    let url = r.url;
    if (remote) {
      if (
        url === "/state" ||
        r.method !== "GET" ||
        url.startsWith("/firmware/")
      ) {
        if (!token || r.headers["x-pair"] !== token) return out({}, 403);
        if (url === "/state" && r.method === "GET") {
          let row = current(),
            source = JSON.parse(row.body),
            value = {};
          for (let k of [
            "notes",
            "conflicts",
            "duty",
            "hz",
            "on",
            "guess",
            "stage",
            "attempts",
            "route",
            "minutes",
            "wires",
            "fc",
            "m",
            "dead",
            "level",
            "tab",
            "page",
          ])
            if (k in source) value[k] = source[k];
          return out({ id: row.id, value });
        }
        if (url === "/state" && r.method === "POST") {
          let data = await read(r);
          const { notes, client } = data.value;
          if (typeof notes !== "string" || notes.length > 10000 || !client)
            return out({ error: "配对笔记最多 10000 字符，尚未保存" }, 400);
          if (!notes || notes === JSON.parse(current().body).notes)
            inbox.delete(client);
          else inbox.set(client, notes);
          return out({ id: data.id });
        }
        if (!url.startsWith("/firmware/") || r.method !== "GET")
          return out({}, 403);
      } else if (
        !/^\/(?:[A-Za-z0-9._-]+\.(?:html|css|m?js|jpg)|assets\/images\/[a-z0-9-]+\.(?:jpg|png))?$/.test(
          url,
        )
      )
        return out({}, 403);
    }
    if (url === "/inbox") return out([...inbox.values()]);
    if (url === "/health")
      return out({ pid: process.pid, tag: path.basename(home), version: 1 });
    if (r.method === "POST") {
      if (r.headers["content-type"] !== "application/json") return out({}, 415);
      let data = await read(r);
      if (url === "/state") {
        if (data.id !== current().id)
          return out({ error: "另一个窗口已修改，请先导出本页再刷新" }, 409);
        const previous = JSON.parse(current().body).records ?? [];
        const next = data.value.records;
        const changed =
          next?.length &&
          (next.length > previous.length ||
            (JSON.stringify(next.at(-1)) !== JSON.stringify(previous.at(-1)) &&
              next.length === previous.length));
        const body = JSON.stringify(data.value);
        db.exec("BEGIN IMMEDIATE");
        let id;
        try {
          id = db
            .prepare("insert into history(stamp,body) values(?,?)")
            .run(new Date().toISOString(), body).lastInsertRowid;
          db.prepare("delete from history where id<=?").run(id - 80);
          if (changed)
            snapshot(
              "experiment-" + String(id).padStart(12, "0") + "-" + next.length,
            );
          db.exec("COMMIT");
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
        return out({ id });
      }
      if (url === "/compile")
        return out(await require("./compile.cjs")(data.code));
      if (url.startsWith("/service/"))
        return out(await require("./service.cjs")(url.split("/").pop(), data));
      if (url === "/pair") return out(await pair(data.enable));
      // post
      return out({}, 404);
    }
    if (url === "/state") {
      let row = current();
      return out({ id: row.id, value: JSON.parse(row.body) });
    }
    let fw = url.match(/^\/firmware\/(1[0-8]|[1-9])\/([0-3])$/);
    if (fw) {
      let base = "firmware/p" + fw[1] + "-" + fw[2];
      return out({
        config: fs.readFileSync(base + ".c", "utf8"),
        src: fs.readFileSync("firmware/lab.c", "utf8"),
        size: fs.statSync(base + ".bin").size,
      });
    }
    if (url === "/history")
      return out(
        db.prepare("select id,stamp from history order by id desc").all(),
      );
    if (/^\/version\/\d+$/.test(url))
      return out(
        JSON.parse(
          db
            .prepare("select body from history where id=?")
            .get(+url.split("/").pop()).body,
        ),
      );
    if (url === "/snapshots")
      return out(
        fs
          .readdirSync(home)
          .filter((n) => /^(day|experiment)-[\d-]+\.json$/.test(n))
          .sort(
            (a, b) =>
              fs.statSync(path.join(home, b)).mtimeMs -
              fs.statSync(path.join(home, a)).mtimeMs,
          ),
      );
    if (/^\/snap\/(day|experiment)-[\d-]+\.json$/.test(url))
      return out(
        JSON.parse(fs.readFileSync(path.join(home, url.slice(6)), "utf8")),
      );
    // get
    if (url === "/") url = "/index.html";
    if (
      !/^\/(?:assets\/images\/)?[a-zA-Z0-9._-]+$/.test(url) ||
      !types[url.split(".").pop()]
    )
      return out({}, 404);
    const contents = fs.readFileSync(path.join(__dirname, "public", url));
    res.writeHead(200, {
      "Content-Type": types[url.split(".").pop()],
      "Cache-Control": "no-cache",
      "Content-Security-Policy":
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
    });
    res.end(contents);
  } catch (e) {
    out({ error: e.message }, 400);
  }
}
const server = http.createServer(serve);
server.listen(+(process.env.PORT ?? 17651), "127.0.0.1", () =>
  console.log("READY http://127.0.0.1:" + server.address().port),
);
