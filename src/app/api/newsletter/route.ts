import { NextRequest } from "next/server";
import { convexMutate } from "@/lib/convex-server";
import { clientIp, isEmail, rateLimit, sanitizeText } from "@/lib/security";
import { verifyTurnstile } from "@/lib/turnstile";

/**
 * Iscrizione alla newsletter dal sito pubblico.
 * Anti-spam: honeypot + Turnstile + rate limit. I dati arrivano a Convex
 * con la guardia server-side: il browser non parla mai direttamente col database.
 */
export async function POST(req: NextRequest): Promise<Response> {
  const ip = clientIp(req.headers);
  if (!rateLimit(`newsletter:${ip}`, 5, 10 * 60_000)) {
    return Response.json({ ok: false, error: "Troppi tentativi. Riprova più tardi." }, { status: 429 });
  }

  let body: Record<string, unknown> | null = null;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "Richiesta non valida." }, { status: 400 });
  }

  // honeypot
  if (typeof body.company === "string" && body.company.length > 0) {
    return Response.json({ ok: true });
  }

  if (!(await verifyTurnstile(body.turnstileToken, ip))) {
    return Response.json(
      { ok: false, error: "Verifica di sicurezza non riuscita. Ricarica la pagina e riprova." },
      { status: 403 }
    );
  }

  const email = sanitizeText(body.email, 200).toLowerCase();
  if (!isEmail(email)) {
    return Response.json({ ok: false, error: "Inserisci un indirizzo email valido." }, { status: 400 });
  }

  try {
    await convexMutate("newsletter:subscribe", { email, source: "sito" });
    return Response.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Errore di iscrizione. Riprova.";
    return Response.json({ ok: false, error: msg }, { status: 500 });
  }
}
