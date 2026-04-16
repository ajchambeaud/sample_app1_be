import express from "express";
import cors from "cors";
import passport from "./auth/passport";
import { env } from "./config/env";
import { sequelize } from "./config/db";
import "./models";
import authRoutes from "./routes/auth.routes";
import booksRoutes from "./routes/books.routes";
import uploadsRoutes from "./routes/uploads.routes";
import { errorHandler } from "./middleware/error";

async function bootstrap() {
  const app = express();

  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(passport.initialize());

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.use("/auth", authRoutes);
  app.use("/books", booksRoutes);
  app.use("/uploads", uploadsRoutes);

  app.use(errorHandler);

  await sequelize.authenticate();
  await sequelize.sync();

  app.listen(env.port, () => {
    console.log(`Backend listening on :${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error("Failed to start backend", err);
  process.exit(1);
});
