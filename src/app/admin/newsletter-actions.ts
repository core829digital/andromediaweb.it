"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { verifySessionToken } from "@/lib/auth";
import { convexAction, convexMutate, convexQueryGuarded, audit } from "@/lib/convex-server";
import { isEmail, rateLimit, sanitizeText } from "@/lib/security";
import type { Campaign, Subscriber } from "@/components/admin/newsletter-types";

export type ActionResult = { ok: boolean; error?: string; id?: string };

/** Preflight comune: sessione valida + rate limit. */
async function requireAdmin(): Promise<string> {
  const jar = await cookies();
  const email = verifySessionToken(jar.get("aw_admin")?.value);
  if (!email) throw new Error("Sessione scaduta. Effettua di nuovo l'accesso.");
  if (!rateLimit(`admin:${email}`, 60, 60_000)) {
    throw new Error("Troppe operazioni in sequenza: attendi qualche secondo.");
  }
  return email;
}

function fail(err: unknown): ActionResult {
  return { ok: false, error: err instanceof Error ? err.message : "Errore inatteso." };
}

/* ========================= Blocchi ========================= */

export type BlockInput = {
  type: string;
  text?: string;
  url?: string;
  alt?: string;
  caption?: string;
  color?: string;
  size?: number;
};

const BLOCK_TYPES = ["heading", "text", "image", "button", "divider", "spacer"];
const BUTTON_COLORS = ["#0B0B0B", "#E8503A", "#1F6FEB", "#0F7B4F", "#7A5AF8"];

function cleanUrl(value: unknown): string | undefined {
  const raw = sanitizeText(value, 500).trim();
  if (!raw) return undefined;
  if (!/^https?:\/\/[^\s]{1,500}$/.test(raw)) return undefined;
  return raw;
}

function sanitizeBlocks(input: unknown): BlockInput[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 60).map((raw): BlockInput => {
    const b = (raw ?? {}) as Record<string, unknown>;
    const type = typeof b.type === "string" && BLOCK_TYPES.includes(b.type) ? b.type : "text";
    const out: BlockInput = { type };
    if (typeof b.text === "string") out.text = sanitizeText(b.text, 4000);
    const url = cleanUrl(b.url);
    if (url) out.url = url;
    if (typeof b.alt === "string") out.alt = sanitizeText(b.alt, 200);
    if (typeof b.caption === "string") out.caption = sanitizeText(b.caption, 300);
    if (typeof b.color === "string" && BUTTON_COLORS.includes(b.color)) out.color = b.color;
    if (typeof b.size === "number" && Number.isFinite(b.size)) {
      out.size = Math.max(0, Math.min(80, Math.trunc(b.size)));
    }
    return out;
  });
}

export interface CampaignInput {
  title: string;
  subject: string;
  previewText?: string;
  blocks: BlockInput[];
  audience: string;
}

function campaignArgs(data: CampaignInput) {
  const title = sanitizeText(data.title, 160);
  const subject = sanitizeText(data.subject, 200);
  if (!title) throw new Error("Il titolo interno è obbligatorio.");
  if (!subject) throw new Error("L'oggetto dell'email è obbligatorio.");
  return {
    title,
    subject,
    ...(data.previewText ? { previewText: sanitizeText(data.previewText, 200) } : {}),
    blocks: sanitizeBlocks(data.blocks),
    audience: sanitizeText(data.audience, 60) || "all",
  };
}

/* ========================= Letture protette ========================= */

export async function newsList(): Promise<{
  ok: boolean;
  campaigns?: Campaign[];
  subscribers?: Subscriber[];
  error?: string;
}> {
  try {
    await requireAdmin();
    const [campaigns, subscribers] = await Promise.all([
      convexQueryGuarded("newsletter:listCampaigns"),
      convexQueryGuarded("newsletter:listSubscribers"),
    ]);
    return {
      ok: true,
      campaigns: campaigns as Campaign[],
      subscribers: subscribers as Subscriber[],
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Errore di caricamento." };
  }
}

export async function newsPreview(payload: {
  subject: string;
  previewText?: string;
  blocks: BlockInput[];
}): Promise<{ ok: boolean; html?: string; error?: string }> {
  try {
    await requireAdmin();
    const result = (await convexQueryGuarded("newsletter:previewHtml", {
      subject: sanitizeText(payload.subject, 200) || "Anteprima newsletter",
      ...(payload.previewText ? { previewText: sanitizeText(payload.previewText, 200) } : {}),
      blocks: sanitizeBlocks(payload.blocks),
    })) as { html: string };
    return { ok: true, html: result.html };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Errore di anteprima." };
  }
}

/* ========================= Campagne ========================= */

export async function newsCampaignSave(
  id: string | null,
  data: CampaignInput
): Promise<ActionResult> {
  try {
    const email = await requireAdmin();
    const args = campaignArgs(data);
    if (id) {
      await convexMutate("newsletter:campaignUpdate", { id, ...args });
      await audit(email, "newsletter.update", args.title);
      return { ok: true, id };
    }
    const newId = (await convexMutate("newsletter:campaignCreate", {
      ...args,
      createdBy: email,
    })) as string;
    await audit(email, "newsletter.create", args.title);
    return { ok: true, id: newId };
  } catch (err) {
    return fail(err);
  }
}

export async function newsCampaignSchedule(id: string, scheduledAt: number): Promise<ActionResult> {
  try {
    const email = await requireAdmin();
    if (!Number.isFinite(scheduledAt)) throw new Error("Data non valida.");
    await convexMutate("newsletter:campaignSchedule", { id, scheduledAt });
    await audit(email, "newsletter.schedule", id, new Date(scheduledAt).toISOString());
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function newsCampaignUnschedule(id: string): Promise<ActionResult> {
  try {
    const email = await requireAdmin();
    await convexMutate("newsletter:campaignUnschedule", { id });
    await audit(email, "newsletter.unschedule", id);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function newsCampaignSendNow(id: string): Promise<ActionResult> {
  try {
    const email = await requireAdmin();
    await convexMutate("newsletter:campaignSendNow", { id });
    await audit(email, "newsletter.send", id);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function newsCampaignDuplicate(id: string): Promise<ActionResult> {
  try {
    const email = await requireAdmin();
    const newId = (await convexMutate("newsletter:campaignDuplicate", { id })) as string;
    await audit(email, "newsletter.duplicate", id);
    return { ok: true, id: newId };
  } catch (err) {
    return fail(err);
  }
}

export async function newsCampaignRemove(id: string): Promise<ActionResult> {
  try {
    const email = await requireAdmin();
    await convexMutate("newsletter:campaignRemove", { id });
    await audit(email, "newsletter.remove", id);
    revalidatePath("/newsletter/disiscrizione");
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function newsTestSend(payload: {
  to: string;
  subject: string;
  previewText?: string;
  blocks: BlockInput[];
}): Promise<ActionResult> {
  try {
    const email = await requireAdmin();
    const to = sanitizeText(payload.to, 200).toLowerCase();
    if (!isEmail(to)) throw new Error("Inserisci un indirizzo email valido per la prova.");
    await convexAction("newsletter:sendTest", {
      to,
      subject: sanitizeText(payload.subject, 200) || "Prova newsletter",
      ...(payload.previewText ? { previewText: sanitizeText(payload.previewText, 200) } : {}),
      blocks: sanitizeBlocks(payload.blocks),
    });
    await audit(email, "newsletter.test", to);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

/* ========================= Iscritti ========================= */

export async function newsSubscriberAdd(data: {
  email: string;
  name?: string;
  group?: string;
}): Promise<ActionResult> {
  try {
    const email = await requireAdmin();
    const address = sanitizeText(data.email, 200).toLowerCase();
    if (!isEmail(address)) throw new Error("Inserisci un indirizzo email valido.");
    const result = (await convexMutate("newsletter:subscribe", {
      email: address,
      ...(data.name ? { name: sanitizeText(data.name, 120) } : {}),
      ...(data.group ? { group: sanitizeText(data.group, 60) } : {}),
      source: "backoffice",
    })) as { status: string };
    await audit(email, "newsletter.subscriber.add", address, result.status);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function newsSubscriberRemove(id: string): Promise<ActionResult> {
  try {
    const email = await requireAdmin();
    await convexMutate("newsletter:subscriberRemove", { id });
    await audit(email, "newsletter.subscriber.remove", id);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}
