import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { env } from "../../config/env";
import { AppError } from "../../utils/errors";
import { parseLimit, parsePage, parseSortOrder } from "../../utils/validation";

export async function stats(_req: Request, res: Response) {
  const [users, stores, ratings] = await Promise.all([
    prisma.user.count(), prisma.store.count(), prisma.rating.count()
  ]);
  res.json({ success: true, data: { totalUsers: users, totalStores: stores, totalRatings: ratings } });
}

export async function createUser(req: Request, res: Response) {
  const { name, email, address, password, role } = req.body as { name: string; email: string; address: string; password: string; role: Role };
  if (await prisma.user.findUnique({ where: { email } })) throw new AppError(409, "An account with this email already exists.");
  const hash = await bcrypt.hash(password, env.bcryptSaltRounds);
  const user = await prisma.user.create({ data: { name, email, address, password: hash, role }, select: { id: true, name: true, email: true, address: true, role: true, createdAt: true } });
  res.status(201).json({ success: true, message: "User created successfully.", data: { user } });
}

export async function listUsers(req: Request, res: Response) {
  const page = parsePage(req.query.page);
  const limit = parseLimit(req.query.limit);
  const q = String(req.query.search ?? "").trim();
  const role = String(req.query.role ?? "");
  const sortBy = String(req.query.sortBy ?? "createdAt");
  const sortOrder = parseSortOrder(req.query.order);
  const allowed = ["name", "email", "address", "role", "createdAt"];
  const sort = allowed.includes(sortBy) ? sortBy : "createdAt";
  const orderBy = { [sort]: sortOrder } as Prisma.UserOrderByWithRelationInput;
  const where: Prisma.UserWhereInput = {
    ...(q ? { OR: [ { name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { address: { contains: q, mode: "insensitive" } } ] } : {}),
    ...(Object.values(Role).includes(role as Role) ? { role: role as Role } : {})
  };
  const [items, total] = await Promise.all([
    prisma.user.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy,
      select: { id: true, name: true, email: true, address: true, role: true, createdAt: true,
        ownedStore: { select: { id: true, name: true, ratings: { select: { rating: true } } } } } }),
    prisma.user.count({ where })
  ]);
  const data = items.map(({ ownedStore, ...user }) => ({
    ...user,
    ownedStore: ownedStore ? { id: ownedStore.id, name: ownedStore.name,
      averageRating: ownedStore.ratings.length ? Number((ownedStore.ratings.reduce((sum, r) => sum + r.rating, 0) / ownedStore.ratings.length).toFixed(2)) : null,
      totalRatings: ownedStore.ratings.length } : null
  }));
  res.json({ success: true, data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
}

export async function getUser(req: Request, res: Response) {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: { id: true, name: true, email: true, address: true, role: true, createdAt: true,
      ownedStore: { select: { id: true, name: true, email: true, address: true, ratings: { select: { rating: true } } } } }
  });
  if (!user) throw new AppError(404, "User not found.");
  const { ownedStore, ...rest } = user;
  res.json({ success: true, data: { user: { ...rest, ownedStore: ownedStore ? {
    id: ownedStore.id, name: ownedStore.name, email: ownedStore.email, address: ownedStore.address,
    averageRating: ownedStore.ratings.length ? Number((ownedStore.ratings.reduce((s, r) => s + r.rating, 0) / ownedStore.ratings.length).toFixed(2)) : null,
    totalRatings: ownedStore.ratings.length
  } : null } } });
}

export async function createStore(req: Request, res: Response) {
  const { name, email, address, ownerId } = req.body as { name: string; email: string; address: string; ownerId?: string | null };
  if (ownerId) {
    const owner = await prisma.user.findUnique({ where: { id: ownerId }, include: { ownedStore: true } });
    if (!owner || owner.role !== Role.STORE_OWNER) throw new AppError(400, "Choose an existing user with the Store Owner role.");
    if (owner.ownedStore) throw new AppError(409, "This store owner is already assigned to a store.");
  }
  const store = await prisma.store.create({ data: { name, email, address, ownerId: ownerId ?? null }, include: { owner: { select: { id: true, name: true, email: true } } } });
  res.status(201).json({ success: true, message: "Store created successfully.", data: { store } });
}

export async function listStores(req: Request, res: Response) {
  const page = parsePage(req.query.page);
  const limit = parseLimit(req.query.limit);
  const q = String(req.query.search ?? "").trim();
  const sortBy = String(req.query.sortBy ?? "createdAt");
  const sortOrder = parseSortOrder(req.query.order);
  const allowed = ["name", "email", "address", "createdAt"];
  const sort = allowed.includes(sortBy) ? sortBy : "createdAt";
  const orderBy = { [sort]: sortOrder } as Prisma.StoreOrderByWithRelationInput;
  const where: Prisma.StoreWhereInput = q ? { OR: [ { name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { address: { contains: q, mode: "insensitive" } } ] } : {};
  const [items, total] = await Promise.all([
    prisma.store.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy,
      include: { owner: { select: { id: true, name: true, email: true } }, _count: { select: { ratings: true } } } }),
    prisma.store.count({ where })
  ]);
  const aggregates = items.length ? await prisma.rating.groupBy({ by: ["storeId"], where: { storeId: { in: items.map((s) => s.id) } }, _avg: { rating: true }, _count: { _all: true } }) : [];
  const statsByStore = new Map(aggregates.map((item) => [item.storeId, item] as const));
  res.json({ success: true, data: items.map((s) => {
    const stats = statsByStore.get(s.id);
    return { id: s.id, name: s.name, email: s.email, address: s.address, owner: s.owner,
      overallRating: stats?._avg.rating ? Number(stats._avg.rating.toFixed(2)) : null,
      totalRatings: stats?._count._all ?? 0, createdAt: s.createdAt };
  }), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
}

export async function getStore(req: Request, res: Response) {
  const store = await prisma.store.findUnique({ where: { id: req.params.id },
    include: { owner: { select: { id: true, name: true, email: true } }, _count: { select: { ratings: true } } } });
  if (!store) throw new AppError(404, "Store not found.");
  const aggregate = await prisma.rating.aggregate({ where: { storeId: store.id }, _avg: { rating: true }, _count: { _all: true } });
  res.json({ success: true, data: { store: { id: store.id, name: store.name, email: store.email, address: store.address,
    owner: store.owner, overallRating: aggregate._avg.rating ? Number(aggregate._avg.rating.toFixed(2)) : null, totalRatings: aggregate._count._all } } });
}
