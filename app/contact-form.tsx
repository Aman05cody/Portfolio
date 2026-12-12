"use client";

import { useRef, useState, type FormEvent } from "react";

export function ContactForm() {
  const sending = useRef(false);
  const [status, setStatus] = useState({ kind: "idle", text: "" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    const form = event.currentTarget;
    setStatus({ kind: "sending", text: "Sending message…" });
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const payload = await response.json();
      if (!payload || typeof payload !== "object" || !("message" in payload) || typeof payload.message !== "string") {
        throw new Error("Unexpected contact response");
      }
      const { message } = payload;
      if (response.ok) form.reset();
      setStatus({ kind: response.ok ? "success" : "error", text: message });
    } catch {
      setStatus({ kind: "error", text: "The form could not connect. Please retry or use the email link." });
    } finally {
      sending.current = false;
    }
  }

  return <form className="write-form" method="post" onSubmit={submit} aria-label="Contact form">
    <label>Name<input name="name" autoComplete="name" required maxLength={80}/></label>
    <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
    <label>Message<textarea name="message" rows={5} required minLength={10} maxLength={2000}/></label>
    <div className="sr-only" aria-hidden="true">
      <label>Leave this field empty<input name="website" tabIndex={-1} autoComplete="off"/></label>
    </div>
    <button className="button primary" type="submit" disabled={status.kind === "sending"}>Send Message</button>
    <p role={status.kind === "error" ? "alert" : "status"} className="write-status">{status.text}</p>
  </form>;
}
