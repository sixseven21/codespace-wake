// 临时探针：验证 Netlify Blobs 在 v1 函数里能不能用。用完删除。
exports.handler = async (event) => {
  try {
    const { getStore } = require("@netlify/blobs");
    const store = getStore("flags");
    const q = event.queryStringParameters || {};
    if (q.set) {
      await store.set("probe", q.set);
      return { statusCode: 200, body: "set:" + q.set };
    }
    const v = await store.get("probe");
    return { statusCode: 200, body: "get:" + (v === null ? "null" : v) };
  } catch (e) {
    return { statusCode: 500, body: "ERR:" + (e && e.message ? e.message : String(e)) };
  }
};
