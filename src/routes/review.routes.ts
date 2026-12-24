import { Router } from "express";
import {
  getAllReviews,
  getMyReviews,
  deleteReview,
} from "../controllers/review.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/my", requireAuth, requireRole("CUSTOMER", "ADMIN"), getMyReviews);
router.get("/", requireAuth, requireRole("ADMIN"), getAllReviews);
router.delete("/:id", requireAuth, requireRole("ADMIN"), deleteReview);

export const reviewRoutes = router;
