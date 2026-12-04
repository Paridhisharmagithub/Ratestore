import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/errors";
import { parseLimit, parsePage, parseSortOrder } from "../../utils/validation";

export async function createRating(req: Request, res: Response) {
  const { storeId, rating } = req.body as { storeId: string; rating: number };
  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { id: true } });
  if (!store) throw new AppError(404, "Store not found.");
  const existing = await prisma.rating.findUnique({ where: { userId_storeId: { userId: req.user!.id, storeId } } });
  if (existing) throw new AppError(409, "You have already rated this store. Update your existing rating instead.");
  const created = await prisma.rating.create({ data: { userId: req.user!.id, storeId, rating } });
  res.status(201).json({ success: true, message: "Rating submitted successfully.", data: { rating: created } });
}

export async function updateRating(req: Request, res: Response) {
  const { rating } = req.body as { rating: number };
  const result = await prisma.rating.updateMany({ where: { id: req.params.id, userId: req.user!.id }, data: { rating } });
  if (result.count === 0) throw new AppError(404, "Rating not found or you do not have permission to update it.");
  const updated = await prisma.rating.findUnique({ where: { id: req.params.id } });
  res.json({ success: true, message: "Rating updated successfully.", data: { rating: updated } });
}

export async function myRatings(req: Request, res: Response) {
  const page = parsePage(req.query.page);
  const limit = parseLimit(req.query.limit);
  const sortBy = String(req.query.sortBy ?? "updatedAt");
  const order = parseSortOrder(req.query.order);
  const sort = ["createdAt", "updatedAt", "rating", "name"].includes(sortBy) ? sortBy : "updatedAt";
  const orderBy: Prisma.RatingOrderByWithRelationInput = sort === "name" ? { store: { name: order } } : sort === "rating" ? { rating: order } : sort === "createdAt" ? { createdAt: order } : { updatedAt: order };
  const [ratings, total] = await Promise.all([
    prisma.rating.findMany({ where: { userId: req.user!.id }, skip: (page - 1) * limit, take: limit,
      orderBy, include: { store: { select: { id: true, name: true, address: true } } } }),
    prisma.rating.count({ where: { userId: req.user!.id } })
  ]);
  res.json({ success: true, data: ratings, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
}
