"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { site } from "@/lib/site-data";
import { Turnstile } from "@/components/turnstile";
import { trackEvent } from "@/lib/analytics";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", message: "", company: "" });
  const [turnstileToken, setTurnstileToken] = useState("");
  const [resetKey, setResetKey] = useState(0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, turnstileToken, source: "contatti" }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error ?? "errore");
      trackEvent("generate_lead", { form: "contatti" });
      setState("sent");
    } catch (err) {
      setError(err instanceof Error && err.message !== "errore" ? err.message : "");
      setResetKey((k) => k + 1);
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <div className="flex flex-col items-center justify-center gap-5 rounded-2xl border border-foreground/20 p-14 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-foreground text-background">
          <Icon name="check" size={20} />
        </span>
        <p className="font-heading text-[1.08rem] leading-[1.35]">Messaggio ricevuto</p>
        <p className="text-sm text-muted-foreground">
          Ti risponderemo al più presto — siamo operativi 24/7.
        </p>
      </div>
    );
  }

  const inputCls =
    "h-11 w-full rounded-xl border border-border bg-transparent px-4 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground";

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <input
        required
        placeholder="Nome e cognome"
        maxLength={100}
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        className={inputCls}
      />
      <input
        required
        type="email"
        placeholder="Email"
        maxLength={200}
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        className={inputCls}
      />
      {/* honeypot anti-spam: nascosto agli umani */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        placeholder="Company"
        value={form.company}
        onChange={(e) => setForm({ ...form, company: e.target.value })}
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
      />
      <textarea
        required
        rows={5}
        maxLength={4000}
        placeholder="Raccontaci il tuo progetto…"
        value={form.message}
        onChange={(e) => setForm({ ...form, message: e.target.value })}
        className="w-full rounded-xl border border-border bg-transparent px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground"
      />
      <Turnstile onToken={setTurnstileToken} resetSignal={resetKey} className="min-h-[65px]" />
      <button
        type="submit"
        disabled={state === "sending"}
        className="group flex h-12 items-center justify-center gap-3 rounded-full bg-foreground font-sans text-xs tracking-[0.02em] text-background transition-colors hover:bg-muted-foreground disabled:opacity-50"
      >
        {state === "sending" ? "Trasmissione…" : "Invia messaggio"}
        <Icon name="send" size={14} />
      </button>
      {state === "error" && (
        <p className="text-xs text-muted-foreground">
          {error || "Ops, qualcosa è andato storto."} Scrivici direttamente a{" "}
          <a href={`mailto:${site.contact.email}`} className="underline">
            {site.contact.email}
          </a>
          .
        </p>
      )}
    </form>
  );
}
