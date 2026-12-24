import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/db.js";

export const getAdminOverview = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const [
      totalOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      totalProducts,
      lowStockCount,
      totalCategories,
      totalUsers,
      revenueAgg,
      recentOrders,
      recentUsers,
      lowStockProducts,
      activeCoupons,
      totalReviews,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { orderStatus: "PENDING" } }),
      prisma.order.count({ where: { orderStatus: "DELIVERED" } }),
      prisma.order.count({ where: { orderStatus: "CANCELLED" } }),
      prisma.product.count(),
      prisma.product.count({ where: { stock: { lte: 10 } } }),
      prisma.category.count(),
      prisma.betterUser.count(),
      prisma.order.aggregate({
        where: { orderStatus: { not: "CANCELLED" } },
        _sum: { finalAmount: true },
      }),
      prisma.order.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: {
              email: true,
              profile: { select: { fullName: true } },
            },
          },
          _count: { select: { items: true } },
        },
      }),
      prisma.betterUser.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          emailVerified: true,
          createdAt: true,
        },
      }),
      prisma.product.findMany({
        where: { stock: { lte: 10 } },
        take: 6,
        orderBy: { stock: "asc" },
        select: {
          id: true,
          name: true,
          slug: true,
          stock: true,
          price: true,
          category: { select: { name: true } },
        },
      }),
      prisma.coupon.count({ where: { isActive: true } }),
      prisma.review.count(),
    ]);

    const totalRevenue = revenueAgg._sum.finalAmount || 0;

    res.json({
      success: true,
      data: {
        kpis: {
          totalRevenue,
          totalOrders,
          pendingOrders,
          deliveredOrders,
          cancelledOrders,
          totalUsers,
          totalProducts,
          lowStockCount,
          totalCategories,
          activeCoupons,
          totalReviews,
        },
        recentOrders: recentOrders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          customerName: o.user.profile?.fullName || o.user.email.split("@")[0],
          customerEmail: o.user.email,
          itemsCount: o._count.items,
          finalAmount: o.finalAmount,
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          orderStatus: o.orderStatus,
          createdAt: o.createdAt,
        })),
        recentUsers,
        lowStockProducts,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getCustomerOverview = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userEmail = req.user?.email;
    if (!userEmail) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const appUser = await prisma.user.findUnique({
      where: { email: userEmail },
      include: { profile: true },
    });

    if (!appUser) {
      res.json({
        success: true,
        data: {
          kpis: {
            totalOrders: 0,
            activeOrders: 0,
            deliveredOrders: 0,
            totalSpent: 0,
            wishlistCount: 0,
            reviewsCount: 0,
          },
          recentOrders: [],
          profile: null,
        },
      });
      return;
    }

    const [
      totalOrders,
      activeOrders,
      deliveredOrders,
      spentAgg,
      wishlistCount,
      reviewsCount,
      recentOrders,
    ] = await Promise.all([
      prisma.order.count({ where: { userId: appUser.id } }),
      prisma.order.count({
        where: {
          userId: appUser.id,
          orderStatus: { in: ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"] },
        },
      }),
      prisma.order.count({
        where: { userId: appUser.id, orderStatus: "DELIVERED" },
      }),
      prisma.order.aggregate({
        where: {
          userId: appUser.id,
          orderStatus: { not: "CANCELLED" },
        },
        _sum: { finalAmount: true },
      }),
      prisma.wishlistItem.count({ where: { userId: appUser.id } }),
      prisma.review.count({ where: { userId: appUser.id } }),
      prisma.order.findMany({
        where: { userId: appUser.id },
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          items: {
            include: {
              product: {
                select: {
                  name: true,
                  slug: true,
                  images: { where: { isPrimary: true }, take: 1, select: { url: true } },
                },
              },
            },
          },
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        kpis: {
          totalOrders,
          activeOrders,
          deliveredOrders,
          totalSpent: spentAgg._sum.finalAmount || 0,
          wishlistCount,
          reviewsCount,
        },
        recentOrders,
        profile: appUser.profile,
      },
    });
  } catch (err) {
    next(err);
  }
};
