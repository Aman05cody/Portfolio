import { z } from "zod";
import { profile } from "./portfolio";

const form = z.object({
  name: z.string().trim().min(1).max(80).regex(/^[^\r\n\x00-\x1f\x7f]+$/u),
  email: z.email().max(254),
  message: z.string().trim().min(10).max(2000),
  website: z.string().max(200),
});

const limitScript = `
for i, key in ipairs(KEYS) do
  if tonumber(redis.call('GET', key) or '0') >= tonumber(ARGV[i]) then return 0 end
end
for i, key in ipairs(KEYS) do
  if redis.call('INCR', key) == 1 then redis.call('EXPIRE', key, ARGV[i + 2]) end
end
return 1
`;

const maxBytes = 12_000;

function result(status: number, message: string) {
  return Response.json({ message }, {
    status,
    headers: { "Cache-Control": "no-store", ...(status === 429 ? { "Retry-After": "900" } : {}) },
  });
}

async function readBody(request: Request) {
  if (!request.body || Number(request.headers.get("content-length")) > maxBytes) throw new Error("Body size");
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error("Body size");
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode()) as unknown;
  } finally {
    reader.releaseLock();
  }
}

async function digest(value: string) {
  const buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function handleContact(request: Request, env: Record<string, string | undefined>, send = fetch) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" || (origin && origin !== new URL(request.url).origin)) {
    return result(403, "Open the portfolio and use its contact form.");
  }
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return result(415, "This form requires a JSON submission.");
  }
  const validation = form.safeParse(await readBody(request).catch(() => undefined));
  if (!validation.success) return result(400, "Enter a name, valid email, and a message of 10–2,000 characters.");
  const { name, email, message, website } = validation.data;
  if (website) return result(400, "This submission could not be accepted.");

  const { RESEND_API_KEY, CONTACT_FROM_EMAIL, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN } = env;
  if (!RESEND_API_KEY || !CONTACT_FROM_EMAIL || !UPSTASH_REDIS_REST_URL?.startsWith("https://") || !UPSTASH_REDIS_REST_TOKEN) {
    return result(503, "The form is temporarily unavailable. Please use the email link.");
  }

  try {
    const ip = (env.VERCEL ? request.headers.get("x-vercel-forwarded-for") : null)?.split(",")[0].trim();
    const visitor = await digest(UPSTASH_REDIS_REST_TOKEN + (ip || email.toLowerCase()));
    const limit = await send(UPSTASH_REDIS_REST_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${UPSTASH_REDIS_REST_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", limitScript, 2, `portfolio:contact:${visitor}`, "portfolio:contact:site", 3, 25, 900, 86400]),
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!limit.ok) return result(503, "The form is temporarily unavailable. Please use the email link.");
    const { result: allowed } = z.object({ result: z.number() }).parse(await limit.json());
    if (allowed === 0) return result(429, "The form has reached its sending limit. Please try again later or use the email link.");
    if (allowed !== 1) return result(503, "The form is temporarily unavailable. Please use the email link.");

    const key = await digest(JSON.stringify([name, email, message]));
    const response = await send("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `portfolio-contact/${key}`,
      },
      body: JSON.stringify({
        from: CONTACT_FROM_EMAIL,
        to: [profile.email],
        reply_to: email,
        subject: "New portfolio contact message",
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      }),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!response.ok) return result(502, "The email provider could not accept the message. Please retry or use the email link.");
    const receipt = z.object({ id: z.string().min(1) }).safeParse(await response.json());
    if (!receipt.success) {
      return result(502, "The email provider did not confirm acceptance. Please retry or use the email link.");
    }
    return result(200, "Your message was accepted for delivery.");
  } catch {
    return result(503, "The form is temporarily unavailable. Please retry or use the email link.");
  }
}
