import { Router } from "express";
import {
  getAdminOverview,
  getCustomerOverview,
} from "../controllers/dashboard.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/admin/overview", requireAuth, requireRole("ADMIN"), getAdminOverview);
router.get(
  "/customer/overview",
  requireAuth,
  requireRole("CUSTOMER", "ADMIN"),
  getCustomerOverview
);

export const dashboardRoutes = router;
