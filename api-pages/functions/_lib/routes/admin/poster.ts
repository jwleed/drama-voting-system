import { Hono } from "hono";
import { Env } from "../../db";
import { requireAdmin } from "../../middleware/auth";

const poster = new Hono<{ Bindings: Env }>();

const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

poster.post("/upload/poster", requireAdmin, async (c) => {
  let formData: FormData;
  try {
    formData = await c.req.formData();
  } catch {
    return c.json({ error: "Invalid form data" }, 400);
  }

  const file = formData.get("file") as File | null;
  if (!file || typeof file !== "object" || !("arrayBuffer" in file)) return c.json({ error: "No file provided" }, 400);
  if (!ALLOWED_MIME.includes(file.type)) return c.json({ error: "Unsupported file type" }, 400);
  if (file.size > MAX_BYTES) return c.json({ error: "File too large" }, 400);

  const arrayBuffer = await file.arrayBuffer();
  const gateway = c.env.PINATA_GATEWAY || "https://gateway.pinata.cloud/ipfs";

  // Use Pinata REST API directly (no Node.js stream dependency)
  const pinataForm = new FormData();
  pinataForm.append("file", new Blob([arrayBuffer], { type: file.type }), file.name);
  pinataForm.append("pinataMetadata", JSON.stringify({ name: file.name }));
  pinataForm.append("pinataOptions", JSON.stringify({ cidVersion: 0 }));

  try {
    const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers: {
        pinata_api_key: c.env.PINATA_API_KEY,
        pinata_secret_api_key: c.env.PINATA_SECRET_KEY,
      },
      body: pinataForm,
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("Pinata error:", err);
      return c.json({ error: "Upload failed" }, 500);
    }

    const data = await res.json<{ IpfsHash: string }>();
    const cid = data.IpfsHash;
    return c.json({ cid, url: `${gateway}/${cid}` });
  } catch (err) {
    console.error("Pinata upload error:", err);
    return c.json({ error: "Internal server error" }, 500);
  }
});

export default poster;
