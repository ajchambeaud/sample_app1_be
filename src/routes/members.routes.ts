import { Router } from "express";
import { Op, UniqueConstraintError, WhereOptions } from "sequelize";
import { z } from "zod";
import { Member } from "../models";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";

const router = Router();

// Member records hold personal data (national id, email, phone), so every
// endpoint requires auth — unlike authors, there is no public listing.
router.use(requireAuth);

const memberSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  nationalId: z.string().min(1).max(50),
  email: z.string().email().max(200),
  phone: z.string().max(50).default(""),
});

const memberUpdateSchema = memberSchema.partial();

router.get("/", async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const where: WhereOptions = q
      ? {
          [Op.or]: [
            { firstName: { [Op.like]: `%${q}%` } },
            { lastName: { [Op.like]: `%${q}%` } },
            { nationalId: { [Op.like]: `%${q}%` } },
            { email: { [Op.like]: `%${q}%` } },
          ],
        }
      : {};

    const { rows, count } = await Member.findAndCountAll({
      where,
      order: [
        ["lastName", "ASC"],
        ["firstName", "ASC"],
      ],
      offset: (page - 1) * limit,
      limit,
    });

    res.json({ members: rows, page, limit, total: count });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const member = await Member.findByPk(req.params.id);
    if (!member) return res.status(404).json({ error: "NotFound" });
    res.json({ member });
  } catch (err) {
    next(err);
  }
});

router.post("/", validateBody(memberSchema), async (req, res, next) => {
  try {
    const input = req.body as z.infer<typeof memberSchema>;
    const member = await Member.create(input);
    res.status(201).json({ member });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      return res.status(409).json({ error: "Conflict", message: "A member with that national id or email already exists" });
    }
    next(err);
  }
});

router.put("/:id", validateBody(memberUpdateSchema), async (req, res, next) => {
  try {
    const member = await Member.findByPk(req.params.id);
    if (!member) return res.status(404).json({ error: "NotFound" });
    await member.update(req.body as z.infer<typeof memberUpdateSchema>);
    res.json({ member });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      return res.status(409).json({ error: "Conflict", message: "A member with that national id or email already exists" });
    }
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const member = await Member.findByPk(req.params.id);
    if (!member) return res.status(404).json({ error: "NotFound" });
    await member.destroy();
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
