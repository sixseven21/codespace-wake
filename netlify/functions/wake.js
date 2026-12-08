const API = "https://api.github.com";
const SUB_YAML = `mixed-port: 7890
allow-lan: false
mode: rule
log-level: info
proxies:
  - name: "我的节点-美国"
    type: vless
    server: glorious-tribble-j4xxrjvj75jcp656-8080.app.github.dev
    port: 443
    uuid: a8313bb3-621d-41ac-83e1-c325208ef2ac
    udp: true
    tls: true
    servername: glorious-tribble-j4xxrjvj75jcp656-8080.app.github.dev
    network: ws
    ws-opts:
      path: /video
      headers:
        Host: glorious-tribble-j4xxrjvj75jcp656-8080.app.github.dev
proxy-groups:
  - name: "选择节点"
    type: select
    proxies:
      - "我的节点-美国"
      - DIRECT
rules:
  - MATCH,选择节点
`;
async function gh(path, method = "GET", body = null) {
  const res = await fetch(API + path, {
    method,
    headers: {
      "Authorization": `Bearer ${process.env.GH_TOKEN}`,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "codespace-wake",
    },
    body: body ? JSON.stringify(body) : null,
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch (e) {}
  return { ok: res.ok, status: res.status, data };
}
function page(title, msg) {
  return {
    statusCode: 200,
    headers: { "content-type": "text/html;charset=utf-8" },
    body:
      `<!doctype html><html lang="zh"><head><meta charset="utf-8">` +
      `<meta name="viewport" content="width=device-width,initial-scale=1">` +
      `<title>${title}</title></head>` +
      `<body style="font-family:sans-serif;text-align:center;padding-top:15vh">` +
      `<h2>${title}</h2><p>${msg}</p></body></html>`,
  };
}
function base() {
  return `/user/codespaces/${process.env.CODESPACE_NAME}`;
}
async function ensureStarted() {
  const st = await gh(base());
  if (!st.ok) return false;
  if (st.data.state === "Available") {
    await gh(`${base()}/ports/8080/visibility`, "POST", { visibility: "public" });
    return true;
  }
  const r = await gh(`${base()}/start`, "POST");
  if (!r.ok) return false;
  try {
    await fetch(`${process.env.URL}/.netlify/functions/poll-background?key=${process.env.WAKE_KEY}`);
  } catch (e) {}
  return true;
}
exports.handler = async (event) => {
  const q = event.queryStringParameters || {};
  let key = q.key;
  let route = q.route;
  try {
    const raw = new URL(event.rawUrl);
    if (!key) key = raw.searchParams.get("key");
    if (!route) {
      if (raw.pathname === "/sub") route = "sub";
      else if (raw.pathname === "/status") route = "status";
      else if (raw.pathname === "/stop") route = "stop";
      else route = "home";
    }
  } catch (e) {}
  if (key !== process.env.WAKE_KEY) {
    return page("无权访问", "链接不对，请用我发给你的那个链接。");
  }
  if (route === "sub") {
    await ensureStarted();
    return {
      statusCode: 200,
      headers: {
        "content-type": "text/yaml;charset=utf-8",
        "profile-update-interval": "24",
        "subscription-userinfo": "upload=0; download=0; total=0; expire=0",
      },
      body: SUB_YAML,
    };
  }
  if (route === "stop") {
    const st = await gh(base());
    if (st.ok && st.data.state === "Available") {
      const r = await gh(`${base()}/stop`, "POST");
      return page(r.ok ? "已关机" : "关机失败",
        r.ok ? "机器停了，不再烧时长。" : `GitHub 返回 ${r.status}`);
    }
    return page("本来就是关着的", "没有在烧时长，放心。");
  }
  if (route === "status") {
    const st = await gh(base());
    if (!st.ok) return page("查询失败", `GitHub 返回 ${st.status}`);
    return page("当前状态", st.data.state === "Available" ? "机器开着，可以连接。" : "机器关着，更新一下订阅就能启动。");
  }
  const ok = await ensureStarted();
  return page(ok ? "正在开机" : "启动失败",
    ok ? "程序已经在启动你的机器了，大约等 5 分钟，再回软件里点连接。" : "告诉我一声，我来处理。");
};
