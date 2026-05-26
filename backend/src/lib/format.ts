export const OTT_DISPLAY: Record<string, string> = {
  netflix: "Netflix",
  wavve: "Wavve",
  disney_plus: "Disney+",
  tving: "Tving",
  other: "Other",
};

export function posterUrl(cid: string | null): string | null {
  const gateway =
    process.env.PINATA_GATEWAY || "https://gateway.pinata.cloud/ipfs";
  return cid ? `${gateway}/${cid}` : null;
}

export function rankChange(
  current: number,
  yesterday: number | null
): string {
  if (yesterday === null) return "NEW";
  if (current < yesterday) return "UP";
  if (current > yesterday) return "DOWN";
  return "SAME";
}
