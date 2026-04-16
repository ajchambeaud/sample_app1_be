import { Request, Response, NextFunction } from "express";
import passport from "../auth/passport";
import { User } from "../models";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  passport.authenticate("jwt", { session: false }, (err: unknown, user: User | false) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    req.user = user;
    next();
  })(req, res, next);
}
