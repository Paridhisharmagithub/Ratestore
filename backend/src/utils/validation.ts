import { z } from "zod";

export const nameSchema = z.string().trim().min(20, "Name must contain at least 20 characters.").max(60, "Name must not exceed 60 characters.");
export const addressSchema = z.string().trim().min(1, "Address is required.").max(400, "Address must not exceed 400 characters.");
export const emailSchema = z.string().trim().email("Enter a valid email address.").max(255).transform((value) => value.toLowerCase());
export const passwordSchema = z.string()
  .min(8, "Password must contain at least 8 characters.")
  .max(16, "Password must not exceed 16 characters.")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
  .regex(/[^A-Za-z0-9\s]/, "Password must include at least one special character.");
export const ratingSchema = z.number().int().min(1).max(5);

export function parsePage(value: unknown, fallback = 1) {
  const parsed = Number(value ?? fallback);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}
export function parseLimit(value: unknown, fallback = 10) {
  const parsed = Number(value ?? fallback);
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, 100) : fallback;
}
export function parseSortOrder(value: unknown): "asc" | "desc" {
  return value === "desc" ? "desc" : "asc";
}
