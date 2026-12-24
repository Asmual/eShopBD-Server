import { Router } from "express";
import {
  getAllOrders,
  getMyOrders,
  updateOrderStatus,
} from "../controllers/order.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/my", requireAuth, requireRole("CUSTOMER", "ADMIN"), getMyOrders);
router.get("/", requireAuth, requireRole("ADMIN"), getAllOrders);
router.patch("/:id/status", requireAuth, requireRole("ADMIN"), updateOrderStatus);

export const orderRoutes = router;
