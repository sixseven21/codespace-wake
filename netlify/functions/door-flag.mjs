import { getStore } from "@netlify/blobs";

// 给开门员看的纸条：只回答"现在需不需要开门"（布尔值 + 这次唤醒的时间戳）。
// 纸条只由 poll-background 在用户唤醒机器、且门锁着时立起；门开或超时后会被撕掉。
export default async () => {
  const headers = { "content-type": "application/json" };
  try {
    const store = getStore("flags");
    const v = await store.get("door");
    if (!v) {
      return new Response(JSON.stringify({ needed: false }), { headers });
    }
    let ts = 0;
    try { ts = JSON.parse(v).ts || 0; } catch (e) { /* 忽略 */ }
    return new Response(JSON.stringify({ needed: true, ts }), { headers });
  } catch (e) {
    return new Response(
      JSON.stringify({ needed: false, err: String((e && e.message) || e) }),
      { headers }
    );
  }
};
