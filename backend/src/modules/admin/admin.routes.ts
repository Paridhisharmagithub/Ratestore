import { Router } from "express";
import { Role } from "@prisma/client";
import { authenticate, authorize } from "../../middleware/auth";
import { validateBody } from "../../middleware/validate";
import { asyncHandler } from "../../utils/async-handler";
import { createStoreSchema, createUserSchema } from "./admin.schemas";
import * as controller from "./admin.controller";

const router = Router();
router.use(authenticate, authorize(Role.ADMIN));
router.get("/dashboard/stats", asyncHandler(controller.stats));
router.get("/users", asyncHandler(controller.listUsers));
router.post("/users", validateBody(createUserSchema), asyncHandler(controller.createUser));
router.get("/users/:id", asyncHandler(controller.getUser));
router.get("/stores", asyncHandler(controller.listStores));
router.post("/stores", validateBody(createStoreSchema), asyncHandler(controller.createStore));
router.get("/stores/:id", asyncHandler(controller.getStore));
export default router;
