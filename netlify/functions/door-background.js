// 后台函数：专门开门。被调用后反复把 8080 端口设为公开并核对，直到确认公开为止
// 环境变量：GH_TOKEN、WAKE_KEY、CODESPACE_NAME

const API = "https://api.github.com";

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
  try { data = JSON.parse(text); } catch (e) { /* 非 JSON */ }
  return { ok: res.ok, status: res.status, data };
}

const sleep = (s) => new Promise((r) => setTimeout(r, s));

async function portIsPublic(base) {
  const r = await gh(`${base}/ports`);
  if (!r.ok || !r.data || !Array.isArray(r.data.ports)) return false;
  const p = r.data.ports.find((x) => x.port === 8080);
  return !!p && p.visibility === "public";
}

exports.handler = async (event) => {
  const q = event.queryStringParameters || {};
  if (q.key !== process.env.WAKE_KEY) {
    return { statusCode: 403, body: "no" };
  }
  const base = `/user/codespaces/${process.env.CODESPACE_NAME}`;
  const st = await gh(base);
  if (!st.ok || st.data.state !== "Available") {
    return { statusCode: 200, body: "not-up" };
  }
  for (let i = 0; i < 45; i++) {
    if (await portIsPublic(base)) return { statusCode: 200, body: "done" };
    await gh(`${base}/ports/8080/visibility`, "POST", { visibility: "public" });
    await sleep(15000);
  }
  return { statusCode: 200, body: (await portIsPublic(base)) ? "done" : "door-stuck" };
};
