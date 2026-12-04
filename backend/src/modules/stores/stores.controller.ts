import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/errors";
import { parseLimit, parsePage, parseSortOrder } from "../../utils/validation";

export async function listStores(req: Request, res: Response) {
  const page = parsePage(req.query.page);
  const limit = parseLimit(req.query.limit);
  const q = String(req.query.search ?? "").trim();
  const sortBy = String(req.query.sortBy ?? "name");
  const order = parseSortOrder(req.query.order);
  const sort = ["name", "email", "address", "createdAt"].includes(sortBy) ? sortBy : "name";
  const orderBy = { [sort]: order } as Prisma.StoreOrderByWithRelationInput;
  const where: Prisma.StoreWhereInput = q ? { OR: [ { name: { contains: q, mode: "insensitive" } }, { address: { contains: q, mode: "insensitive" } } ] } : {};
  const [stores, total] = await Promise.all([
    prisma.store.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy,
      include: { _count: { select: { ratings: true } }, ratings: { where: { userId: req.user!.id }, select: { id: true, rating: true } } } }),
    prisma.store.count({ where })
  ]);
  const aggregates = stores.length ? await prisma.rating.groupBy({ by: ["storeId"], where: { storeId: { in: stores.map((s) => s.id) } }, _avg: { rating: true }, _count: { _all: true } }) : [];
  const statsByStore = new Map(aggregates.map((item) => [item.storeId, item] as const));
  res.json({ success: true, data: stores.map((s) => {
    const stats = statsByStore.get(s.id);
    return { id: s.id, name: s.name, email: s.email, address: s.address,
      overallRating: stats?._avg.rating ? Number(stats._avg.rating.toFixed(2)) : null,
      totalRatings: stats?._count._all ?? 0, userRating: s.ratings[0]?.rating ?? null, userRatingId: s.ratings[0]?.id ?? null };
  }), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
}

export async function getStore(req: Request, res: Response) {
  const store = await prisma.store.findUnique({ where: { id: req.params.id },
    include: { _count: { select: { ratings: true } }, ratings: { where: { userId: req.user!.id }, select: { id: true, rating: true } } } });
  if (!store) throw new AppError(404, "Store not found.");
  const aggregate = await prisma.rating.aggregate({ where: { storeId: store.id }, _avg: { rating: true }, _count: { _all: true } });
  res.json({ success: true, data: { store: { id: store.id, name: store.name, email: store.email, address: store.address,
    overallRating: aggregate._avg.rating ? Number(aggregate._avg.rating.toFixed(2)) : null, totalRatings: aggregate._count._all,
    userRating: store.ratings[0]?.rating ?? null, userRatingId: store.ratings[0]?.id ?? null } } });
}
