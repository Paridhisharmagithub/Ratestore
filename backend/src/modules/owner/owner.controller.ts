import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/errors";
import { parseLimit, parsePage, parseSortOrder } from "../../utils/validation";

async function getOwnedStore(ownerId: string) {
  return prisma.store.findUnique({ where: { ownerId }, include: { _count: { select: { ratings: true } } } });
}

export async function dashboard(req: Request, res: Response) {
  const store = await getOwnedStore(req.user!.id);
  if (!store) {
    res.json({ success: true, data: { store: null, averageRating: null, totalRatings: 0 } });
    return;
  }
  const aggregate = await prisma.rating.aggregate({ where: { storeId: store.id }, _avg: { rating: true }, _count: { _all: true } });
  res.json({ success: true, data: { store: { id: store.id, name: store.name, email: store.email, address: store.address },
    averageRating: aggregate._avg.rating ? Number(aggregate._avg.rating.toFixed(2)) : null, totalRatings: aggregate._count._all } });
}

export async function ratings(req: Request, res: Response) {
  const store = await getOwnedStore(req.user!.id);
  if (!store) { res.json({ success: true, data: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } }); return; }
  const page = parsePage(req.query.page);
  const limit = parseLimit(req.query.limit);
  const sortBy = String(req.query.sortBy ?? "createdAt");
  const order = parseSortOrder(req.query.order);
  const sort = ["createdAt", "updatedAt", "rating", "name", "email"].includes(sortBy) ? sortBy : "createdAt";
  const orderBy: Prisma.RatingOrderByWithRelationInput = sort === "name" ? { user: { name: order } } : sort === "email" ? { user: { email: order } } : sort === "rating" ? { rating: order } : sort === "updatedAt" ? { updatedAt: order } : { createdAt: order };
  const [ratings, total] = await Promise.all([
    prisma.rating.findMany({ where: { storeId: store.id }, skip: (page - 1) * limit, take: limit,
      orderBy, include: { user: { select: { id: true, name: true, email: true } } } }),
    prisma.rating.count({ where: { storeId: store.id } })
  ]);
  res.json({ success: true, data: ratings, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
}
