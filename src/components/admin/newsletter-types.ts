export type CampaignStatus = "draft" | "scheduled" | "sending" | "sent" | "partial";

export type BlockType = "heading" | "text" | "image" | "button" | "divider" | "spacer";

export interface Block {
  type: BlockType;
  text?: string;
  url?: string;
  alt?: string;
  caption?: string;
  color?: string;
  size?: number;
}

export interface Campaign {
  _id: string;
  title: string;
  subject: string;
  previewText?: string;
  blocks: Block[];
  audience: string;
  status: CampaignStatus;
  scheduledAt?: number;
  startedAt?: number;
  sentAt?: number;
  totalCount: number;
  sentCount: number;
  failedCount: number;
  lastError?: string;
  createdBy?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Subscriber {
  _id: string;
  email: string;
  name?: string;
  group?: string;
  status: "subscribed" | "unsubscribed";
  source?: string;
  createdAt: number;
  updatedAt: number;
}

export const STATUS_META: Record<CampaignStatus, { label: string; className: string }> = {
  draft: { label: "Bozza", className: "border-border text-muted-foreground" },
  scheduled: { label: "Programmata", className: "border-foreground text-foreground" },
  sending: { label: "In invio", className: "border-foreground bg-foreground text-background" },
  sent: { label: "Inviata", className: "border-foreground bg-foreground text-background" },
  partial: { label: "Inviata con errori", className: "border-destructive text-destructive" },
};

export const BUTTON_COLORS: Array<{ value: string; label: string }> = [
  { value: "#0B0B0B", label: "Nero" },
  { value: "#E8503A", label: "Corallo" },
  { value: "#1F6FEB", label: "Blu" },
  { value: "#0F7B4F", label: "Verde" },
  { value: "#7A5AF8", label: "Viola" },
];

export function formatDateTime(ms?: number): string {
  if (!ms) return "—";
  return new Date(ms).toLocaleString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function toLocalInputValue(ms?: number): string {
  if (!ms) return "";
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}
