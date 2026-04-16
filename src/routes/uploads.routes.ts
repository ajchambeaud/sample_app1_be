import { Router } from "express";
import { z } from "zod";
import { v4 as uuid } from "uuid";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { presignPut } from "../services/storage.service";
import { User } from "../models";

const router = Router();

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const EXT_BY_TYPE: Record<(typeof ALLOWED_TYPES)[number], string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const coverUrlSchema = z.object({
  filename: z.string().min(1).max(256),
  contentType: z.enum(ALLOWED_TYPES),
});

router.post("/cover-url", requireAuth, validateBody(coverUrlSchema), async (req, res, next) => {
  try {
    const { contentType } = req.body as z.infer<typeof coverUrlSchema>;
    const user = req.user as User;
    const ext = EXT_BY_TYPE[contentType];
    const key = `covers/${user.id}/${uuid()}.${ext}`;
    const uploadUrl = await presignPut(key, contentType);
    res.json({ uploadUrl, key, expiresIn: 300 });
  } catch (err) {
    next(err);
  }
});

export default router;
