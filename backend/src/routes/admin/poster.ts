import { Router, Request, Response, NextFunction } from "express";
import multer from "multer";
import { requireAdmin } from "../../middleware/auth";
import { uploadToPinata } from "../../services/pinata";

const router = Router();

const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Unsupported file type"));
    }
  },
});

function handleUpload(req: Request, res: Response, next: NextFunction): void {
  upload.single("file")(req, res, (err) => {
    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      res.status(400).json({ error: "File too large" });
      return;
    }
    if (err) {
      res.status(400).json({ error: (err as Error).message || "Upload error" });
      return;
    }
    next();
  });
}

router.post(
  "/upload/poster",
  requireAdmin,
  handleUpload,
  async (req: Request, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: "No file provided" });
      return;
    }

    try {
      const { cid, url } = await uploadToPinata(
        req.file.buffer,
        req.file.originalname
      );
      res.json({ cid, url });
    } catch (err) {
      console.error("Pinata upload error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

export default router;
