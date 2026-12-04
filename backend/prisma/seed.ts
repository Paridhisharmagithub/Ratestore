import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const name = process.env.SEED_ADMIN_NAME ?? "RateStore Platform Administrator";
  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@ratestore.local").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const address = process.env.SEED_ADMIN_ADDRESS ?? "RateStore administration office";

  if (!password) {
    throw new Error("Set SEED_ADMIN_PASSWORD in backend/.env before running the seed script.");
  }
  if (password.length < 8 || password.length > 16 || !/[A-Z]/.test(password) || !/[^A-Za-z0-9\s]/.test(password)) {
    throw new Error("Seed admin password must be 8-16 characters and include an uppercase letter and a special character.");
  }

  const passwordHash = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS ?? 12));
  const admin = await prisma.user.upsert({
    where: { email },
    update: { name, address, role: Role.ADMIN, password: passwordHash },
    create: { name, email, address, role: Role.ADMIN, password: passwordHash }
  });
  console.log(`Admin account ready: ${admin.email}`);
}

main()
  .catch((error) => { console.error(error); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
