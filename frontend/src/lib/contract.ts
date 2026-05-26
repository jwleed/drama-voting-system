export const CONTRACT_ADDRESS =
  process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "";

export const CHAIN_ID = parseInt(
  process.env.NEXT_PUBLIC_CHAIN_ID || "11155111",
  10
);

export const ETHERSCAN_BASE =
  process.env.NEXT_PUBLIC_ETHERSCAN_BASE_URL || "https://sepolia.etherscan.io";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

// Minimal ABI — only the functions the frontend needs
export const DRAMA_VOTING_ABI = [
  "function rateDrama(uint256 dramaId, uint8 rating) external",
  "function registerDrama(uint256 dramaId) external",
  "function setDramaActive(uint256 dramaId, bool active) external",
  "function getUserRating(uint256 dramaId, address user) view returns (uint8)",
  "function getDramaStats(uint256 dramaId) view returns (uint256 ratingSum, uint256 ratingCount)",
  "function owner() view returns (address)",
  "event RatingSubmitted(address indexed rater, uint256 indexed dramaId, uint8 rating)",
  "event DramaRegistered(uint256 indexed dramaId)",
  "event DramaActiveChanged(uint256 indexed dramaId, bool active)",
] as const;

export function shortAddress(addr: string): string {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function posterUrl(cid: string | null | undefined): string | null {
  if (!cid) return null;
  const gw =
    process.env.NEXT_PUBLIC_IPFS_GATEWAY_1 ||
    "https://gateway.pinata.cloud/ipfs";
  return `${gw}/${cid}`;
}

export function etherscanAddressUrl(address: string): string {
  return `${ETHERSCAN_BASE}/address/${address}#events`;
}
