import { Router } from "express";
import {
  getProducts,
  getProductBySlug,
  updateProductStock,
  deleteProduct,
} from "../controllers/product.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", getProducts);
router.get("/:slug", getProductBySlug);
router.patch("/:id", requireAuth, requireRole("ADMIN"), updateProductStock);
router.delete("/:id", requireAuth, requireRole("ADMIN"), deleteProduct);

export const productRoutes = router;
