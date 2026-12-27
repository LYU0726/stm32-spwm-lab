const profiles = new Map();
module.exports = async function service(op, data) {
  let { name, url, key, model } = data;
  if (op === "store") {
    if (!name || !model || !key) throw Error("请填写名称、地址、模型和密钥");
    let u;
    try {
      u = new URL(url);
    } catch {
      throw Error("无效的完整地址");
    }
    if (
      (u.protocol !== "https:" &&
        !(
          u.protocol === "http:" &&
          ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname)
        )) ||
      u.username ||
      u.password ||
      u.search ||
      u.hash
    )
      throw Error("仅 HTTPS 或本机接口，请勿在地址中包含密钥");
    profiles.set(name, { name, url, key, model });
  }
  if (op === "remove") profiles.delete(name);
  if (op === "ask") {
    let cfg = profiles.get(name);
    if (!data.allow || !cfg || !data.text) throw Error("没有授权或配置");
    try {
      let r = await fetch(cfg.url, {
        method: "POST",
        signal: AbortSignal.timeout(6000),
        redirect: "error",
        headers: {
          Authorization: "Bearer " + cfg.key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: cfg.model,
          messages: [{ role: "user", content: data.text }],
        }),
      });
      if (!r.ok) throw Error();
      let text = (await r.json()).choices[0].message.content;
      if (typeof text !== "string") throw Error();
      return { text: text.slice(0, 12000) };
    } catch {
      throw Error("服务未响应或拒绝请求");
    }
  }
  return [...profiles.values()].map(({ name, url, model }) => ({
    name,
    url,
    model,
  }));
};
