import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "./worker.mjs";
const id = "abc00000-0000-4000-8000-000000000001",
  env = { SIDEKICK_PUBLISHABLE_KEY: "test" };
const row = {
  id,
  title: "Kia <Bongo>",
  body: "Full price <script>",
  price_php: 200000,
  pickup_area: "Sarrat",
  category: "truck",
  group_slug: "market",
  photo_path: null,
};
const req = (p) =>
  new Request("https://www.365motorsales.com/sidekick-market" + p);
test("partner browse, filters, fresh details, removal and safe contact", async () => {
  let rows = [row],
    last;
  const db = async (url) => {
    last = new URL(url);
    return Response.json(rows);
  };
  const feed = await handle(
    req("/feed?category=truck&q=Kia&min=250&max=300000&sort=price_asc"),
    env,
    db,
  );
  assert.equal(last.searchParams.get("category"), "eq.truck");
  assert.deepEqual(last.searchParams.getAll("price_php"), [
    "gte.250",
    "lte.300000",
  ]);
  assert.equal(last.searchParams.get("order"), "price_php.asc,id.asc");
  assert.deepEqual(Object.keys((await feed.json()).items[0]).sort(), [
    "area",
    "hasPhoto",
    "id",
    "price",
    "title",
  ]);
  const detail = await handle(req("/" + id), env, db);
  assert.equal(detail.status, 200);
  const html = await detail.text();
  assert.match(html, /₱200,000/);
  assert.match(html, /Kia &lt;Bongo&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(
    html,
    /barangaybuddy.com\/groups\/market\?tab=market&amp;topic=/,
  );
  rows = [];
  assert.equal((await handle(req("/" + id), env, db)).status, 404);
  assert.match(
    await (await handle(req(""), env, db)).text(),
    /No shared listings/,
  );
  assert.equal((await handle(req("/feed?category=food"), env, db)).status, 400);
  assert.equal(
    (
      await handle(
        req("/feed"),
        env,
        async () => new Response(null, { status: 503 }),
      )
    ).status,
    503,
  );
});
test("a photo must belong to a currently available partner listing", async () => {
  const photo = [id, id, id + ".jpg"].join("/");
  const calls = [];
  const fetcher = async (url) => {
    calls.push(String(url));
    return calls.length === 1
      ? Response.json([{ ...row, photo_path: photo }])
      : Response.json({
          signedURL: "/object/sign/group-photos/" + photo + "?token=test",
        });
  };
  const res = await handle(req("/" + id + "/photo"), env, fetcher);
  assert.equal(res.status, 302);
  assert.match(
    res.headers.get("location"),
    /^https:\/\/neulsydpktmksbsdpcvy.supabase.co\/storage\/v1\/object\/sign\/group-photos\//,
  );
  assert.equal(
    (await handle(req("/" + id + "/photo"), env, async () => Response.json([])))
      .status,
    404,
  );
});
