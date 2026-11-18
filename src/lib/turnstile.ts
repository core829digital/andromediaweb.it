import "server-only";

/**
 * Verifica server-side dei token Cloudflare Turnstile.
 *
 * - Se AW_TURNSTILE_SECRET non è configurato la verifica viene saltata
 *   (sviluppo locale / prime installazioni). In produzione impostare il
 *   segreto su Vercel: senza di esso i form non sono protetti dai bot.
 * - Fail-closed in caso di errore di rete o token mancante.
 */
export async function verifyTurnstile(token: unknown, ip?: string): Promise<boolean> {
  const secret = process.env.AW_TURNSTILE_SECRET ?? "";
  if (!secret) {
    console.warn("[turnstile] AW_TURNSTILE_SECRET non configurato: verifica saltata.");
    return true;
  }

  const response = typeof token === "string" ? token.trim() : "";
  if (!response || response.length > 4096) return false;

  try {
    const body = new URLSearchParams({ secret, response });
    if (ip && ip !== "local") body.set("remoteip", ip);

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
