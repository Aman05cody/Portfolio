import { z } from "zod";

const form = z.object({
  name: z.string().trim().min(1).max(80).regex(/^[^\r\n\x00-\x1f\x7f]+$/u),
  email: z.email().max(254),
  message: z.string().trim().min(10).max(2000),
  website: z.string().max(200),
});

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

  const formId = env.FORMSPREE_FORM_ID?.trim();
  if (!formId || !/^[a-z0-9]+$/i.test(formId)) {
    return result(503, "The form is temporarily unavailable. Please use the email link.");
  }

  try {
    const response = await send(`https://formspree.io/f/${formId}`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, message }),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
      redirect: "error",
    });
    if (response.status === 429) {
      return result(429, "The form has reached its sending limit. Please try again later or use the email link.");
    }
    if (!response.ok) return result(502, "Formspree could not accept the message. Please retry or use the email link.");

    const receipt = z.object({ ok: z.literal(true) }).safeParse(await response.json().catch(() => undefined));
    if (!receipt.success) return result(502, "Formspree did not confirm acceptance. Please retry or use the email link.");
    return result(200, "Your message was accepted for delivery.");
  } catch {
    return result(503, "The form is temporarily unavailable. Please retry or use the email link.");
  }
}
