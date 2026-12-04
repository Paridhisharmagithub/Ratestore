import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { prisma } from "../../lib/prisma";
import { env } from "../../config/env";
import { AppError } from "../../utils/errors";

const publicUser = (user: { id: string; name: string; email: string; address: string; role: string }) => ({
  id: user.id, name: user.name, email: user.email, address: user.address, role: user.role
});
const cookieOptions = () => ({
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: "lax" as const,
  maxAge: 15 * 60 * 1000,
  path: "/"
});

export async function signup(req: Request, res: Response) {
  const { name, email, address, password } = req.body as { name: string; email: string; address: string; password: string };
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError(409, "An account with this email already exists.");
  const hash = await bcrypt.hash(password, env.bcryptSaltRounds);
  const user = await prisma.user.create({ data: { name, email, address, password: hash, role: "USER" } });
  res.status(201).json({ success: true, message: "Account created successfully. You can now log in.", data: { user: publicUser(user) } });
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body as { email: string; password: string };
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) throw new AppError(401, "Email or password is incorrect.");
  const expiresIn = env.jwtExpiresIn as SignOptions["expiresIn"];
  const token = jwt.sign({}, env.jwtSecret, { subject: user.id, expiresIn });
  res.cookie("ratestore_token", token, cookieOptions());
  res.json({ success: true, message: "Login successful.", data: { user: publicUser(user) } });
}

export async function logout(_req: Request, res: Response) {
  res.clearCookie("ratestore_token", { httpOnly: true, secure: env.nodeEnv === "production", sameSite: "lax", path: "/" });
  res.json({ success: true, message: "Logged out successfully." });
}

export async function me(req: Request, res: Response) {
  res.json({ success: true, data: { user: req.user } });
}

export async function changePassword(req: Request, res: Response) {
  const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string };
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user || !(await bcrypt.compare(currentPassword, user.password))) throw new AppError(400, "Current password is incorrect.");
  const hash = await bcrypt.hash(newPassword, env.bcryptSaltRounds);
  await prisma.user.update({ where: { id: user.id }, data: { password: hash } });
  res.json({ success: true, message: "Password updated successfully. Please log in again if your session expires." });
}
