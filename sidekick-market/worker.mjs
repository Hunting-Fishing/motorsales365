const root = "/sidekick-market";
export const categories = new Map(
  Object.entries({
    car: "Cars, SUVs & vans",
    truck: "Trucks & pickups",
    motorcycle: "Motorcycles",
    boat: "Boats",
    equipment: "Heavy equipment",
    tires: "Vehicle tires",
    parts: "Automotive parts & accessories",
    airplane: "Aircraft",
    drone: "Drones & aerial equipment",
    salvage: "Automotive salvage",
    other: "Other transport vehicles",
  }),
);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const source = "https://neulsydpktmksbsdpcvy.supabase.co";
const cash = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const headers = {
  "cache-control": "private, no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};
function reply(body, status = 200, type = "text/html; charset=utf-8") {
  return new Response(body, {
    status,
    headers: {
      ...headers,
      "content-type": type,
      "content-security-policy":
        "default-src 'none'; img-src 'self' https://neulsydpktmksbsdpcvy.supabase.co; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}
const style = `
*{box-sizing:border-box}body{margin:0;color:#182431;background:#f6f7f9;font:16px/1.5 system-ui,sans-serif}header{background:#122333;color:white}header div,main{max-width:1160px;margin:auto;padding:18px 24px}header div,nav{display:flex;gap:18px;align-items:center;flex-wrap:wrap}header a{color:white;font-weight:700}a{color:#125999;text-underline-offset:3px}h1{line-height:1.12;font-size:clamp(28px,5vw,42px);margin:24px 0 8px}nav{gap:8px;margin:18px 0}nav a,.button{display:inline-block;text-decoration:none;border:1px solid #c5ced8;border-radius:12px;padding:9px 14px;background:white;color:#172c43;font-weight:650}nav a[aria-current],.primary{background:#163550;color:white;border-color:#163550}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,235px),1fr));gap:16px}.card,article{display:block;background:white;color:inherit;text-decoration:none;border:1px solid #d7dde4;border-radius:16px;overflow:hidden}.card div,article{padding:18px}.card img{width:100%;height:170px;object-fit:cover}.card strong{font-size:1.2rem}.card h2{font-size:1.02rem;margin:4px 0}.area,.note{color:#526271}.photos{max-width:100%;max-height:480px;border-radius:14px}.desc{white-space:pre-wrap;overflow-wrap:anywhere}.price{font-size:1.6rem;font-weight:750}.empty{padding:24px;border:1px dashed #bdc7d1;border-radius:14px;background:white}.pager{display:flex;gap:12px;margin:18px 0}.card:hover,.button:hover{outline:2px solid #4383aa}.card:focus-visible,a:focus-visible{outline:3px solid #126bb3}p{margin:8px 0 16px}h1,h2{overflow-wrap:anywhere}
`;
function page(title, body, status = 200) {
  return reply(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      esc(title) +
      " | 365 Motor Sales</title><style>" +
      style +
      '</style></head><body><header><div><a href="/">365 Motor Sales</a><span>Community Marketplace</span></div></header><main>' +
      body +
      "</main></body></html>",
    status,
  );
}
const missing = () =>
  page(
    "Listing unavailable",
    '<h1>Listing unavailable</h1><p>This ad is no longer available here.</p><a class="button" href="' +
      root +
      '">Browse community listings</a>',
    404,
  );
function card(row) {
  const href = root + "/" + row.id;
  return (
    '<a class="card" href="' +
    href +
    '">' +
    (row.hasPhoto
      ? '<img loading="lazy" src="' + href + '/photo" alt="">'
      : "") +
    "<div><strong>" +
    esc(cash.format(row.price)) +
    "</strong><h2>" +
    esc(row.title) +
    '</h2><span class="area">' +
    esc(row.area) +
    "</span></div></a>"
  );
}
function pageLink(input, n) {
  const params = new URLSearchParams(input);
  params.set("page", String(n));
  return root + "?" + params;
}
export async function handle(request, env, fetcher = fetch) {
  const url = new URL(request.url),
    path = url.pathname.replace(/\/$/, "");
  if (request.method === "HEAD") {
    const res = await handle(new Request(request.url), env, fetcher);
    return new Response(null, { status: res.status, headers: res.headers });
  }
  if (request.method !== "GET")
    return reply("Method not allowed", 405, "text/plain");
  const parts = path.split("/").slice(2),
    [id, action] = parts;
  const feed = id === "feed" && parts.length === 1,
    single = uuid.test(id || "");
  if (
    (path !== root && !path.startsWith(root + "/")) ||
    (parts.length &&
      !feed &&
      !(
        single &&
        (parts.length === 1 || (parts.length === 2 && action === "photo"))
      ))
  )
    return missing();
  const params = url.searchParams,
    category = params.get("category"),
    pageNum = Number(params.get("page") || 1);
  if (
    (category && !categories.has(category)) ||
    !Number.isSafeInteger(pageNum) ||
    pageNum < 1 ||
    pageNum > 10000
  )
    return reply("Invalid category or page", 400, "text/plain");
  const api = new URL("/rest/v1/market_365_listings", source),
    q = api.searchParams;
  q.set(
    "select",
    single
      ? "id,title,body,price_php,pickup_area,category,condition,photo_path,group_slug"
      : "id,title,price_php,pickup_area,category,photo_path",
  );
  if (single) q.set("id", "eq." + id);
  else {
    if (category) q.set("category", "eq." + category);
    const term = (params.get("q") || "")
      .slice(0, 80)
      .replace(/[^\p{L}\p{N} -]/gu, " ")
      .trim();
    if (term) q.set("title", "ilike.*" + term + "*");
    for (const [name, op] of [
      ["min", "gte"],
      ["max", "lte"],
    ]) {
      if (params.has(name)) {
        const v = Number(params.get(name));
        if (!Number.isFinite(v) || v < 0)
          return reply("Invalid price", 400, "text/plain");
        q.append("price_php", op + "." + v);
      }
    }
    const sort = params.get("sort");
    q.set(
      "order",
      sort === "price_asc"
        ? "price_php.asc,id.asc"
        : sort === "price_desc"
          ? "price_php.desc,id.asc"
          : "created_at.desc,id.asc",
    );
  }
  const size = feed ? 4 : 24;
  q.set("limit", single ? "1" : String(size + 1));
  if (!single) q.set("offset", String((pageNum - 1) * size));
  const auth = { apikey: env.SIDEKICK_PUBLISHABLE_KEY };
  try {
    const res = await fetcher(api, {
      headers: auth,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw Error("feed");
    const data = await res.json();
    if (single) {
      const item = data[0];
      if (!item) return missing();
      if (action === "photo") {
        if (
          !item.photo_path ||
          !/^[a-f0-9-]{36}\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png)$/i.test(
            item.photo_path,
          )
        )
          return missing();
        const signed = await fetcher(
          source + "/storage/v1/object/sign/group-photos/" + item.photo_path,
          {
            method: "POST",
            headers: { ...auth, "content-type": "application/json" },
            body: JSON.stringify({ expiresIn: 60 }),
            signal: AbortSignal.timeout(8000),
          },
        );
        if (!signed.ok) return missing();
        const { signedURL } = await signed.json();
        if (
          typeof signedURL !== "string" ||
          !signedURL.startsWith("/object/sign/group-photos/")
        )
          return missing();
        return new Response(null, {
          status: 302,
          headers: { ...headers, location: source + "/storage/v1" + signedURL },
        });
      }
      const origin =
        "https://barangaybuddy.com/groups/" +
        encodeURIComponent(item.group_slug) +
        "?tab=market&topic=" +
        item.id;
      return page(
        item.title,
        '<a href="' +
          root +
          "?category=" +
          item.category +
          '">‹ ' +
          esc(categories.get(item.category)) +
          "</a><article><h1>" +
          esc(item.title) +
          '</h1><p class="price">' +
          esc(cash.format(item.price_php)) +
          "</p>" +
          (item.photo_path
            ? '<img class="photos" src="' +
              root +
              "/" +
              item.id +
              '/photo" alt="' +
              esc(item.title) +
              '">'
            : "") +
          '<p class="area">' +
          esc(item.pickup_area) +
          '</p><p class="desc">' +
          esc(item.body) +
          '</p><a class="button primary" href="' +
          esc(origin) +
          '">Contact seller on Barangay Sidekick</a></article>',
      );
    }
    const items = data
      .slice(0, size)
      .map((r) => ({
        id: r.id,
        title: r.title,
        price: Number(r.price_php),
        area: r.pickup_area,
        hasPhoto: !!r.photo_path,
      }));
    if (feed) return reply(JSON.stringify({ items }), 200, "application/json");
    const nav = [["", "All"], ...categories]
      .map(
        ([k, v]) =>
          "<a " +
          (k === (category || "") ? 'aria-current="page" ' : "") +
          'href="' +
          root +
          (k ? "?category=" + k : "") +
          '">' +
          esc(v) +
          "</a>",
      )
      .join("");
    const pager =
      (pageNum > 1
        ? '<a class="button" href="' +
          esc(pageLink(params, pageNum - 1)) +
          '">Previous</a>'
        : "") +
      (data.length > size
        ? '<a class="button" href="' +
          esc(pageLink(params, pageNum + 1)) +
          '">More listings</a>'
        : "");
    return page(
      "Barangay Sidekick listings",
      '<h1>Barangay Sidekick listings</h1><p class="note">Local sellers share their ads here with the same full asking price.</p><nav aria-label="Listing categories">' +
        nav +
        "</nav>" +
        (items.length
          ? '<div class="grid">' + items.map(card).join("") + "</div>"
          : '<p class="empty">No shared listings here yet.</p>') +
        '<div class="pager">' +
        pager +
        "</div>",
    );
  } catch {
    return feed
      ? reply(
          JSON.stringify({ error: "temporarily unavailable" }),
          503,
          "application/json",
        )
      : page(
          "Temporarily unavailable",
          "<h1>Couldn’t load listings</h1><p>Please try again shortly.</p>",
          503,
        );
  }
}
export default {
  fetch(request, env) {
    return handle(request, env);
  },
};
