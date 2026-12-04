import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validateBody } from "../../middleware/validate";
import { asyncHandler } from "../../utils/async-handler";
import { changePasswordSchema, loginSchema, signupSchema } from "./auth.schemas";
import * as controller from "./auth.controller";

const router = Router();
router.post("/signup", validateBody(signupSchema), asyncHandler(controller.signup));
router.post("/login", validateBody(loginSchema), asyncHandler(controller.login));
router.post("/logout", asyncHandler(controller.logout));
router.get("/me", authenticate, asyncHandler(controller.me));
router.patch("/change-password", authenticate, validateBody(changePasswordSchema), asyncHandler(controller.changePassword));
export default router;
