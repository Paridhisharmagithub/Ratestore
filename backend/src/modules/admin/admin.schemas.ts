import { z } from "zod";
import { addressSchema, emailSchema, nameSchema, passwordSchema } from "../../utils/validation";

export const createUserSchema = z.object({
  name: nameSchema, email: emailSchema, address: addressSchema, password: passwordSchema,
  role: z.enum(["ADMIN", "USER", "STORE_OWNER"])
});
export const createStoreSchema = z.object({
  name: z.string().trim().min(2, "Store name must contain at least 2 characters.").max(120),
  email: emailSchema,
  address: addressSchema,
  ownerId: z.string().uuid().optional().nullable()
});
