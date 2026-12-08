import { getStore } from "@netlify/blobs";

// 同步链后台函数：只在订阅把机器从关机唤醒时，才会被 wake.js 叫起来。
// 跟着这一次开机走：盯着节点地址看门的状态——
//   302 = 门锁着 → 在 Blobs 里立一张纸条（door），开门员看到会立刻来开门；
//   400 = 门开了 → 撕掉纸条，收工。
// 最多约 12 分钟；超时撕纸条退出。用户没唤醒时，它根本不会运行。

const NODE_URL = "https://glorious-tribble-j4xxrjvj75jcp656-8080.app.github.dev/video";
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

async function nodeCode() {
  try {
    const res = await fetch(NODE_URL, { redirect: "manual" });
    return res.status;
  } catch (e) {
    return 0;
  }
}

export default async (req) => {
  const url = new URL(req.url);
  if (url.searchParams.get("key") !== process.env.WAKE_KEY) {
    return new Response("no", { status: 403 });
  }
  const store = getStore("flags");
  const startedAt = Date.now();
  let flagged = false;
  try {
    for (let i = 0; i < 48; i++) {
      const code = await nodeCode();
      if (code === 400) {
        if (flagged) await store.delete("door");
        return new Response("door-open");
      }
      if (code === 302 && !flagged) {
        await store.set("door", JSON.stringify({ needed: true, ts: startedAt }));
        flagged = true;
      }
      await sleep(15);
    }
  } finally {
    if (flagged) {
      try { await store.delete("door"); } catch (e) { /* 忽略 */ }
    }
  }
  return new Response("timeout");
};
