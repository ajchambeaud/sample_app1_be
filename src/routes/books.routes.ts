import { Router } from "express";
import { Op, WhereOptions } from "sequelize";
import { z } from "zod";
import { Book, Tag, User } from "../models";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { serializeBook, serializeBooks } from "../services/books.service";
import { resolveTags, slugify } from "../services/tags.service";
import { deleteObject } from "../services/storage.service";

const router = Router();

// Include used everywhere a book is serialized so `book.tags` is populated.
const tagInclude = { model: Tag, as: "tags", through: { attributes: [] } };

const bookSchema = z.object({
  title: z.string().min(1).max(200),
  author: z.string().min(1).max(200),
  description: z.string().max(5000).default(""),
  isbn: z.string().max(32).nullable().optional(),
  coverKey: z.string().max(512).nullable().optional(),
  authorId: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().min(1).max(50)).max(20).optional(),
});

const bookUpdateSchema = bookSchema.partial();

router.get("/", async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const tagSlug = typeof req.query.tag === "string" ? slugify(req.query.tag) : "";
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const where: WhereOptions = {};
    if (q) {
      Object.assign(where, {
        [Op.or]: [
          { title: { [Op.like]: `%${q}%` } },
          { author: { [Op.like]: `%${q}%` } },
          { isbn: { [Op.like]: `%${q}%` } },
        ],
      });
    }

    // Filter by tag via the join, then load full tag lists for the matched books.
    if (tagSlug) {
      const tag = await Tag.findOne({ where: { slug: tagSlug } });
      const bookIds = tag ? (await tag.getBooks({ attributes: ["id"] })).map((b) => b.id) : [];
      Object.assign(where, { id: { [Op.in]: bookIds } });
    }

    const { rows, count } = await Book.findAndCountAll({
      where,
      include: [tagInclude],
      distinct: true,
      order: [["createdAt", "DESC"]],
      offset: (page - 1) * limit,
      limit,
    });

    res.json({
      books: await serializeBooks(rows),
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
    const book = await Book.findByPk(req.params.id, { include: [tagInclude] });
    if (!book) return res.status(404).json({ error: "NotFound" });
    res.json({ book: await serializeBook(book) });
  } catch (err) {
    next(err);
  }
});

router.post("/", requireAuth, validateBody(bookSchema), async (req, res, next) => {
  try {
    const input = req.body as z.infer<typeof bookSchema>;
    const user = req.user as User;
    const book = await Book.create({
      title: input.title,
      author: input.author,
      description: input.description ?? "",
      isbn: input.isbn ?? null,
      coverKey: input.coverKey ?? null,
      authorId: input.authorId ?? null,
      ownerId: user.id,
    });

    if (input.tags !== undefined) {
      const tags = await resolveTags(input.tags);
      await book.setTags(tags);
      book.tags = tags;
    }

    res.status(201).json({ book: await serializeBook(book) });
  } catch (err) {
    next(err);
  }
});

router.put("/:id", requireAuth, validateBody(bookUpdateSchema), async (req, res, next) => {
  try {
    const book = await Book.findByPk(req.params.id, { include: [tagInclude] });
    if (!book) return res.status(404).json({ error: "NotFound" });
    const user = req.user as User;
    if (book.ownerId !== user.id) return res.status(403).json({ error: "Forbidden" });

    const input = req.body as z.infer<typeof bookUpdateSchema>;

    // If the cover key changes (including being cleared), delete the previous object.
    const previousCoverKey = book.coverKey;
    if (input.coverKey !== undefined && previousCoverKey && previousCoverKey !== input.coverKey) {
      await deleteObject(previousCoverKey).catch((err) => {
        console.warn("Failed to delete previous cover", previousCoverKey, err);
      });
    }

    await book.update({
      ...(input.title !== undefined && { title: input.title }),
      ...(input.author !== undefined && { author: input.author }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.isbn !== undefined && { isbn: input.isbn }),
      ...(input.coverKey !== undefined && { coverKey: input.coverKey }),
      ...(input.authorId !== undefined && { authorId: input.authorId }),
    });

    if (input.tags !== undefined) {
      const tags = await resolveTags(input.tags);
      await book.setTags(tags);
      book.tags = tags;
    }

    res.json({ book: await serializeBook(book) });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ error: "NotFound" });
    const user = req.user as User;
    if (book.ownerId !== user.id) return res.status(403).json({ error: "Forbidden" });

    const coverKey = book.coverKey;
    await book.destroy();
    if (coverKey) {
      await deleteObject(coverKey).catch((err) => {
        console.warn("Failed to delete cover object", coverKey, err);
      });
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
