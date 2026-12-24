import { Router } from "express";
import {
  getAllUsers,
  updateUserRole,
  getMyProfile,
  updateMyProfile,
} from "../controllers/user.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/me", requireAuth, getMyProfile);
router.patch("/me", requireAuth, updateMyProfile);
router.get("/", requireAuth, requireRole("ADMIN"), getAllUsers);
router.patch("/:id/role", requireAuth, requireRole("ADMIN"), updateUserRole);

export const userRoutes = router;
