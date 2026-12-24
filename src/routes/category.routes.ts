import { Router } from "express";
import {
  getCategories,
  createCategory,
  toggleCategory,
  deleteCategory,
} from "../controllers/category.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", getCategories);
router.post("/", requireAuth, requireRole("ADMIN"), createCategory);
router.patch("/:id/toggle", requireAuth, requireRole("ADMIN"), toggleCategory);
router.delete("/:id", requireAuth, requireRole("ADMIN"), deleteCategory);

export const categoryRoutes = router;
