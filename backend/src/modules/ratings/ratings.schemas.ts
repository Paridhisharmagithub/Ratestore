import { z } from "zod";
import { ratingSchema } from "../../utils/validation";
export const createRatingSchema = z.object({ storeId: z.string().uuid(), rating: ratingSchema });
export const updateRatingSchema = z.object({ rating: ratingSchema });
