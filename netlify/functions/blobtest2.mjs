import { getStore } from "@netlify/blobs";

export default async (req) => {
  try {
    const store = getStore("flags");
    const url = new URL(req.url);
    const set = url.searchParams.get("set");
    if (set) {
      await store.set("probe", set);
      return new Response("set:" + set);
    }
    const v = await store.get("probe");
    return new Response("get:" + (v === null ? "null" : v));
  } catch (e) {
    return new Response("ERR:" + (e && e.message ? e.message : String(e)), { status: 500 });
  }
};
