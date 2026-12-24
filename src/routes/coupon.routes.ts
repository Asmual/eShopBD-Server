import { Router } from "express";
import {
  getCoupons,
  createCoupon,
  toggleCoupon,
  deleteCoupon,
} from "../controllers/coupon.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", requireAuth, requireRole("ADMIN"), getCoupons);
router.post("/", requireAuth, requireRole("ADMIN"), createCoupon);
router.patch("/:id/toggle", requireAuth, requireRole("ADMIN"), toggleCoupon);
router.delete("/:id", requireAuth, requireRole("ADMIN"), deleteCoupon);

export const couponRoutes = router;
