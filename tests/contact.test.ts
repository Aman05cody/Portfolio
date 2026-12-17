import assert from "node:assert/strict";
import test from "node:test";
import { handleContact } from "../lib/contact";

const valid = { name: "Visitor", email: "visitor@example.com", message: "Hi there", website: "" };
const env = { FORMSPREE_FORM_ID: "testid" };
function request(body: unknown = valid, origin = "https://site.example") {
  return new Request("https://site.example/api/contact", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
}

test("rejects cross-site, invalid and bot submissions before using providers", async () => {
  const offline: typeof fetch = async () => assert.fail("provider should not be called");
  assert.equal((await handleContact(request(valid, "https://elsewhere.example"), env, offline)).status, 403);
  assert.equal((await handleContact(request({ ...valid, email: "invalid" }), env, offline)).status, 400);
  assert.equal((await handleContact(request({ ...valid, message: "  " }), env, offline)).status, 400);
  assert.equal((await handleContact(request({ ...valid, website: "spam" }), env, offline)).status, 400);
  assert.equal((await handleContact(request({ ...valid, message: "a".repeat(20_000) }), env, offline)).status, 400);
  assert.equal((await handleContact(request(), {}, offline)).status, 503);
});

test("handles Formspree rate limits", async () => {
  const limited: typeof fetch = async () => Response.json({}, { status: 429 });
  assert.equal((await handleContact(request(), env, limited)).status, 429);
});

test("forwards validated fields and requires Formspree acceptance", async () => {
  const send: typeof fetch = async (url, options) => {
    assert.equal(url, "https://formspree.io/f/testid");
    assert.equal(options?.method, "POST");
    assert.equal(new Headers(options?.headers).get("Accept"), "application/json");
    assert.deepEqual(JSON.parse(String(options?.body)), {
      name: valid.name, email: valid.email, message: valid.message,
    });
    return Response.json({ ok: true });
  };
  assert.equal((await handleContact(request(), env, send)).status, 200);
  const unconfirmed: typeof fetch = async () => Response.json({ ok: false });
  assert.equal((await handleContact(request(), env, unconfirmed)).status, 502);
});
