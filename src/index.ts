import express from "express";
import cors from "cors";
import { DataTypes } from "sequelize";
import passport from "./auth/passport";
import { env } from "./config/env";
import { sequelize } from "./config/db";
import "./models";
import authRoutes from "./routes/auth.routes";
import booksRoutes from "./routes/books.routes";
import authorsRoutes from "./routes/authors.routes";
import membersRoutes from "./routes/members.routes";
import uploadsRoutes from "./routes/uploads.routes";
import { errorHandler } from "./middleware/error";

// sequelize.sync() (without alter) creates new tables but never adds a column to
// an existing one. The `books` table predates Author, so add its authorId column here.
async function ensureBooksAuthorIdColumn() {
  const qi = sequelize.getQueryInterface();
  const columns = await qi.describeTable("books");
  if (!("authorId" in columns)) {
    await qi.addColumn("books", "authorId", {
      type: DataTypes.UUID,
      allowNull: true,
    });
    console.log("Migration: added books.authorId column");
  }
}

async function bootstrap() {
  const app = express();

  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(passport.initialize());

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.use("/auth", authRoutes);
  app.use("/books", booksRoutes);
  app.use("/authors", authorsRoutes);
  app.use("/members", membersRoutes);
  app.use("/uploads", uploadsRoutes);

  app.use(errorHandler);

  await sequelize.authenticate();
  await sequelize.sync();
  await ensureBooksAuthorIdColumn();

  app.listen(env.port, () => {
    console.log(`Backend listening on :${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error("Failed to start backend", err);
  process.exit(1);
});
