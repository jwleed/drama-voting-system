import PinataSDK from "@pinata/sdk";
import { Readable } from "stream";

const pinata = new PinataSDK(
  process.env.PINATA_API_KEY!,
  process.env.PINATA_SECRET_KEY!
);

const GATEWAY =
  process.env.PINATA_GATEWAY || "https://gateway.pinata.cloud/ipfs";

export async function uploadToPinata(
  buffer: Buffer,
  filename: string
): Promise<{ cid: string; url: string }> {
  const stream = Readable.from(buffer);
  (stream as unknown as { path: string }).path = filename;

  const result = await pinata.pinFileToIPFS(stream, {
    pinataMetadata: { name: filename },
    pinataOptions: { cidVersion: 0 },
  });

  const cid = result.IpfsHash;
  return { cid, url: `${GATEWAY}/${cid}` };
}
