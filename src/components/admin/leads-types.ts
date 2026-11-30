/** Tipi condivisi della vista "Analisi e-commerce" (vedi convex/leads.ts). */

export type LeadStatus = "new" | "read" | "contacted";

export interface Lead {
  _id: string;
  site: string;
  revenue: string;
  difficulty: string;
  goal: string;
  phone: string;
  email: string;
  source: string;
  status: LeadStatus;
  emailStatus: "pending" | "sent" | "failed";
  emailError?: string;
  createdAt: number;
  updatedAt: number;
}

export interface LeadStats {
  total: number;
  unread: number;
  last7: number;
  last30: number;
  contacted: number;
  contactRate: number;
  emailFailed: number;
  byRevenue: Array<{ label: string; count: number }>;
  daily: Array<{ day: string; count: number }>;
}

export const STATUS_LABEL: Record<LeadStatus, string> = {
  new: "Nuova",
  read: "Letta",
  contacted: "Contattata",
};
