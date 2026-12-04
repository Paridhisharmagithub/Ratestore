import { z } from "zod";
import { addressSchema, emailSchema, nameSchema, passwordSchema } from "../../utils/validation";

export const signupSchema = z.object({ name: nameSchema, email: emailSchema, address: addressSchema, password: passwordSchema });
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Password is required.") });
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: passwordSchema
});
