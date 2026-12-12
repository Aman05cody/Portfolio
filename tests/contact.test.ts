import assert from "node:assert/strict";
import test from "node:test";
import { handleContact } from "../lib/contact";

const valid = { name: "Visitor", email: "visitor@example.com", message: "I have a portfolio question.", website: "" };
const env = { RESEND_API_KEY: "test", CONTACT_FROM_EMAIL: "onboarding@resend.dev", UPSTASH_REDIS_REST_URL: "https://redis.example", UPSTASH_REDIS_REST_TOKEN: "test" };
function request(body: unknown = valid, origin = "https://site.example") {
  return new Request("https://site.example/api/contact", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
}

test("rejects cross-site, invalid and bot submissions before using providers", async () => {
  const offline: typeof fetch = async () => assert.fail("provider should not be called");
  assert.equal((await handleContact(request(valid, "https://elsewhere.example"), env, offline)).status, 403);
  assert.equal((await handleContact(request({ ...valid, email: "invalid" }), env, offline)).status, 400);
  assert.equal((await handleContact(request({ ...valid, website: "spam" }), env, offline)).status, 400);
  assert.equal((await handleContact(request({ ...valid, message: "a".repeat(20_000) }), env, offline)).status, 400);
  assert.equal((await handleContact(request(), {}, offline)).status, 503);
});

test("checks distributed rate limits before sending", async () => {
  const limited: typeof fetch = async (url, options) => {
    assert.equal(url, env.UPSTASH_REDIS_REST_URL);
    const command = JSON.parse(String(options?.body));
    assert.equal(command[0], "EVAL");
    assert.deepEqual(command.slice(-4), [3, 25, 900, 86400]);
    return Response.json({ result: 0 });
  };
  assert.equal((await handleContact(request(), env, limited)).status, 429);
});

test("uses a fixed recipient and consistent idempotency key and requires provider acceptance", async () => {
  const keys: string[] = [];
  const send: typeof fetch = async (url, options) => {
    if (url === env.UPSTASH_REDIS_REST_URL) return Response.json({ result: 1 });
    assert.equal(url, "https://api.resend.com/emails");
    const payload = JSON.parse(String(options?.body));
    assert.deepEqual(payload.to, ["amanprasadbari05@gmail.com"]);
    assert.equal(payload.reply_to, valid.email);
    keys.push(new Headers(options?.headers).get("Idempotency-Key") ?? "");
    return keys.length === 1 ? Response.json({ error: "failure" }, { status: 502 }) : Response.json({ id: "receipt" });
  };
  assert.equal((await handleContact(request(), env, send)).status, 502);
  assert.equal((await handleContact(request(), env, send)).status, 200);
  assert.match(keys[0], /^portfolio-contact\/[0-9a-f]{64}$/);
  assert.equal(keys[0], keys[1]);
});
