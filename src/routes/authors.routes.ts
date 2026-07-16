import { Router } from "express";
import { Op, WhereOptions } from "sequelize";
import { z } from "zod";
import { Author, Book, Tag, User } from "../models";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { serializeAuthor, serializeAuthors } from "../services/authors.service";
import { resolveTags, slugify } from "../services/tags.service";
import { deleteObject } from "../services/storage.service";

const router = Router();

const tagInclude = { model: Tag, as: "tags", through: { attributes: [] } };
const bookInclude = { model: Book, as: "books", include: [tagInclude] };

const authorSchema = z.object({
  name: z.string().min(1).max(200),
  bio: z.string().max(5000).default(""),
  pictureKey: z.string().max(512).nullable().optional(),
  tags: z.array(z.string().min(1).max(50)).max(20).optional(),
});

const authorUpdateSchema = authorSchema.partial();

router.get("/", async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const tagSlug = typeof req.query.tag === "string" ? slugify(req.query.tag) : "";
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const where: WhereOptions = {};
    if (q) {
      Object.assign(where, { name: { [Op.like]: `%${q}%` } });
    }

    if (tagSlug) {
      const tag = await Tag.findOne({ where: { slug: tagSlug } });
      const authorIds = tag ? (await tag.getAuthors({ attributes: ["id"] })).map((a) => a.id) : [];
      Object.assign(where, { id: { [Op.in]: authorIds } });
    }

    const { rows, count } = await Author.findAndCountAll({
      where,
      include: [tagInclude],
      distinct: true,
      order: [["name", "ASC"]],
      offset: (page - 1) * limit,
      limit,
    });

    res.json({
      authors: await serializeAuthors(rows),
      page,
      limit,
      total: count,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const author = await Author.findByPk(req.params.id, { include: [tagInclude, bookInclude] });
    if (!author) return res.status(404).json({ error: "NotFound" });
    res.json({ author: await serializeAuthor(author, { withBooks: true }) });
  } catch (err) {
    next(err);
  }
});

router.post("/", requireAuth, validateBody(authorSchema), async (req, res, next) => {
  try {
    const input = req.body as z.infer<typeof authorSchema>;
    const user = req.user as User;
    const author = await Author.create({
      name: input.name,
      bio: input.bio ?? "",
      pictureKey: input.pictureKey ?? null,
      createdById: user.id,
    });

    if (input.tags !== undefined) {
      const tags = await resolveTags(input.tags);
      await author.setTags(tags);
      author.tags = tags;
    }

    res.status(201).json({ author: await serializeAuthor(author) });
  } catch (err) {
    next(err);
  }
});

router.put("/:id", requireAuth, validateBody(authorUpdateSchema), async (req, res, next) => {
  try {
    const author = await Author.findByPk(req.params.id, { include: [tagInclude] });
    if (!author) return res.status(404).json({ error: "NotFound" });

    const input = req.body as z.infer<typeof authorUpdateSchema>;

    // Replacing/removing the picture: delete the previous object.
    const previousPictureKey = author.pictureKey;
    if (input.pictureKey !== undefined && previousPictureKey && previousPictureKey !== input.pictureKey) {
      await deleteObject(previousPictureKey).catch((err) => {
        console.warn("Failed to delete previous author picture", previousPictureKey, err);
      });
    }

    await author.update({
      ...(input.name !== undefined && { name: input.name }),
      ...(input.bio !== undefined && { bio: input.bio }),
      ...(input.pictureKey !== undefined && { pictureKey: input.pictureKey }),
    });

    if (input.tags !== undefined) {
      const tags = await resolveTags(input.tags);
      await author.setTags(tags);
      author.tags = tags;
    }

    res.json({ author: await serializeAuthor(author) });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const author = await Author.findByPk(req.params.id);
    if (!author) return res.status(404).json({ error: "NotFound" });

    // Unlink books so they don't break, clear tag links, then remove the picture.
    await Book.update({ authorId: null }, { where: { authorId: author.id } });
    await author.setTags([]);
    const pictureKey = author.pictureKey;
    await author.destroy();
    if (pictureKey) {
      await deleteObject(pictureKey).catch((err) => {
        console.warn("Failed to delete author picture", pictureKey, err);
      });
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
