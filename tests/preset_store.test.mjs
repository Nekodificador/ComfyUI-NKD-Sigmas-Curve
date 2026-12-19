// Presets must survive any failed read. Run: node --test tests/preset_store.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { presetStore } from "../src/presetStore.ts";

/** Fake /userdata: `body` is the stored text (null = no file), `status` forces a read error. */
function server(body, status) {
  const s = { body, writes: 0 };
  s.fetchApi = async (url, opt = {}) => {
    if (opt.method !== "POST") {
      if (status) return new Response("", { status });
      return s.body === null ? new Response("", { status: 404 }) : new Response(s.body);
    }
    if (url.includes("overwrite=false") && s.body !== null) return new Response("", { status: 409 });
    s.writes++;
    s.body = opt.body;
    return new Response("{}");
  };
  return s;
}
const store = (s) => presetStore(s.fetchApi, "p.json");
const preset = (name) => ({ name, points: [[0, 1, 1], [1, 0, 1]] });

test("a 404 is an empty list and the first save creates the file", async () => {
  const s = server(null);
  assert.deepEqual(await store(s).list(), []);
  await store(s).save(preset("A"));
  assert.deepEqual(JSON.parse(s.body), [preset("A")]);
});

test("any other read problem throws and writes nothing", async () => {
  const cases = [["[]", 500], ["[]", 403], ["<html>", 0], ['{"a":1}', 0]];
  for (const [body, status] of cases) {
    const s = server(body, status);
    await assert.rejects(store(s).list());
    await assert.rejects(store(s).save(preset("A")));
    await assert.rejects(store(s).remove("A"));
    assert.equal(s.writes, 0);
    assert.equal(s.body, body);
  }
});

test("save replaces by name ignoring case and keeps entries it does not know", async () => {
  const odd = { name: "Odd", future: true };
  const s = server(JSON.stringify([preset("Beta"), odd]));
  await store(s).save({ ...preset("BETA"), tension: 2 });
  assert.deepEqual(JSON.parse(s.body), [{ ...preset("BETA"), tension: 2 }, odd]);
  await store(s).remove("beta");
  assert.deepEqual(JSON.parse(s.body), [odd]);
});
