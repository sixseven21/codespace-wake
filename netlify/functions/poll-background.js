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
  try { data = JSON.parse(text); } catch (e) {}
  return { ok: res.ok, status: res.status, data };
}
exports.handler = async (event) => {
  const q = event.queryStringParameters || {};
  if (q.key !== process.env.WAKE_KEY) {
    return { statusCode: 403, body: "no" };
  }
  const base = `/user/codespaces/${process.env.CODESPACE_NAME}`;
  for (let i = 0; i < 40; i++) {
    await new Promise((s) => setTimeout(s, 20000));
    const st = await gh(base);
    if (st.ok && st.data.state === "Available") {
      await gh(`${base}/ports/8080/visibility`, "POST", { visibility: "public" });
      return { statusCode: 200, body: "done" };
    }
  }
  return { statusCode: 200, body: "timeout" };
};
