"use server";

import { cookies } from "next/headers";
import { verifySessionToken } from "@/lib/auth";
import { convexMutate, convexQueryGuarded, audit } from "@/lib/convex-server";
import { rateLimit } from "@/lib/security";
import type { Lead, LeadStats, LeadStatus } from "@/components/admin/leads-types";

/**
 * Server actions della vista "Analisi e-commerce": i dati dei lead sono personali,
 * quindi letture e scritture passano SOLO dal server con sessione admin + guardia Convex.
 */

type Result<T = undefined> = { ok: boolean; error?: string; data?: T };

async function requireAdmin(): Promise<string> {
  const jar = await cookies();
  const email = verifySessionToken(jar.get("aw_admin")?.value);
  if (!email) throw new Error("Sessione scaduta. Effettua di nuovo l'accesso.");
  if (!rateLimit(`admin:${email}`, 60, 60_000)) {
    throw new Error("Troppe operazioni in sequenza: attendi qualche secondo.");
  }
  return email;
}

function fail(err: unknown): { ok: false; error: string } {
  return { ok: false, error: err instanceof Error ? err.message : "Errore inatteso." };
}

const STATUSES: LeadStatus[] = ["new", "read", "contacted"];

export async function leadsList(): Promise<Result<Lead[]>> {
  try {
    await requireAdmin();
    return { ok: true, data: ((await convexQueryGuarded("leads:list")) as Lead[]) ?? [] };
  } catch (err) {
    return fail(err);
  }
}

export async function leadsStats(): Promise<Result<LeadStats>> {
  try {
    // Lettura leggera usata anche dal badge del menu (polling): niente rate limit sull'admin.
    const jar = await cookies();
    if (!verifySessionToken(jar.get("aw_admin")?.value)) throw new Error("Sessione scaduta.");
    return { ok: true, data: (await convexQueryGuarded("leads:stats")) as LeadStats };
  } catch (err) {
    return fail(err);
  }
}

export async function leadSetStatus(id: string, status: LeadStatus): Promise<Result> {
  try {
    const email = await requireAdmin();
    if (!STATUSES.includes(status)) throw new Error("Stato non valido.");
    await convexMutate("leads:setStatus", { id, status });
    await audit(email, "lead.status", id, status);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function leadsMarkAllRead(): Promise<Result> {
  try {
    const email = await requireAdmin();
    const n = (await convexMutate("leads:markAllRead", {})) as number;
    await audit(email, "lead.readAll", "leads", `${n} lead`);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function leadResendNotify(id: string): Promise<Result> {
  try {
    const email = await requireAdmin();
    await convexMutate("leads:resendNotify", { id });
    await audit(email, "lead.resendEmail", id);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function leadRemove(id: string): Promise<Result> {
  try {
    const email = await requireAdmin();
    await convexMutate("leads:remove", { id });
    await audit(email, "lead.remove", id);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}
