import { Router } from "express";
import { healthRoutes } from "./health.routes.js";
import { productRoutes } from "./product.routes.js";
import { categoryRoutes } from "./category.routes.js";
import { dashboardRoutes } from "./dashboard.routes.js";
import { orderRoutes } from "./order.routes.js";
import { userRoutes } from "./user.routes.js";
import { couponRoutes } from "./coupon.routes.js";
import { reviewRoutes } from "./review.routes.js";

const rootRouter = Router();

// Mount API routes
rootRouter.use("/health", healthRoutes);
rootRouter.use("/products", productRoutes);
rootRouter.use("/categories", categoryRoutes);
rootRouter.use("/dashboard", dashboardRoutes);
rootRouter.use("/orders", orderRoutes);
rootRouter.use("/users", userRoutes);
rootRouter.use("/coupons", couponRoutes);
rootRouter.use("/reviews", reviewRoutes);

// Root API info endpoint
rootRouter.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to eShopBD Multi-Vendor Marketplace API (v1)",
    endpoints: {
      health: "/api/health",
      products: "/api/products",
      categories: "/api/categories",
      dashboard: "/api/dashboard",
      orders: "/api/orders",
      users: "/api/users",
      coupons: "/api/coupons",
      reviews: "/api/reviews",
    },
  });
});

export const apiRouter = rootRouter;
