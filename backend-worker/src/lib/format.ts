export const OTT_DISPLAY: Record<string, string> = {
  netflix: "Netflix",
  wavve: "Wavve",
  disney_plus: "Disney+",
  tving: "Tving",
  other: "Other",
};

export function posterUrl(cid: string | null, gateway: string): string | null {
  return cid ? `${gateway}/${cid}` : null;
}

export function rankChange(current: number, yesterday: number | null): string {
  if (yesterday === null) return "NEW";
  if (current < yesterday) return "UP";
  if (current > yesterday) return "DOWN";
  return "SAME";
}

export function toHttpUrl(url: string): string {
  if (url.startsWith("wss://")) return url.replace("wss://", "https://");
  if (url.startsWith("ws://")) return url.replace("ws://", "http://");
  return url;
}
