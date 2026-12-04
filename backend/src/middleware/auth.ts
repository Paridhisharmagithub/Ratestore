import type { Request, Response, NextFunction, RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";
import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import { AppError } from "../utils/errors";

export interface AuthUser { id: string; name: string; email: string; role: Role; address: string; }
declare global { namespace Express { interface Request { user?: AuthUser } } }

export const authenticate: RequestHandler = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = req.cookies?.ratestore_token as string | undefined;
    if (!token) throw new AppError(401, "Please log in to continue.");
    const payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
    if (typeof payload.sub !== "string") throw new AppError(401, "Invalid session.");
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true, address: true }
    });
    if (!user) throw new AppError(401, "This account is no longer available.");
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof AppError) return next(error);
    return next(new AppError(401, "Your session is invalid or has expired. Please log in again."));
  }
};

export const authorize = (...roles: Role[]): RequestHandler => (req, _res, next) => {
  if (!req.user) return next(new AppError(401, "Please log in to continue."));
  if (!roles.includes(req.user.role)) return next(new AppError(403, "You do not have permission to perform this action."));
  next();
};
