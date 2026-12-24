import { Request, Response, NextFunction } from "express";
import { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "../config/db.js";

export const getAllOrders = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { status, paymentStatus, search, limit = "50", page = "1" } = req.query;
    const take = Math.min(Math.max(parseInt(String(limit), 10) || 50, 1), 100);
    const skip = (Math.max(parseInt(String(page), 10) || 1, 1) - 1) * take;

    const where: Prisma.OrderWhereInput = {};

    if (status && status !== "ALL") {
      where.orderStatus = String(status).toUpperCase() as OrderStatus;
    }

    if (paymentStatus && paymentStatus !== "ALL") {
      where.paymentStatus = String(paymentStatus).toUpperCase() as PaymentStatus;
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { orderNumber: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
        { city: { contains: q, mode: "insensitive" } },
        { user: { email: { contains: q, mode: "insensitive" } } },
      ];
    }

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              phone: true,
              profile: { select: { fullName: true } },
            },
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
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
      data: orders,
      meta: {
        total,
        page: Math.floor(skip / take) + 1,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getMyOrders = async (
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

    const appUser = await prisma.user.findUnique({ where: { email: userEmail } });
    if (!appUser) {
      res.json({ success: true, data: [] });
      return;
    }

    const orders = await prisma.order.findMany({
      where: { userId: appUser.id },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                images: { where: { isPrimary: true }, take: 1, select: { url: true } },
              },
            },
          },
        },
      },
    });

    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
};

export const updateOrderStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = String(req.params.id);
    const { orderStatus, paymentStatus, trackingCode } = req.body;

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, message: "Order not found." });
      return;
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        ...(orderStatus && { orderStatus: String(orderStatus).toUpperCase() as OrderStatus }),
        ...(paymentStatus && {
          paymentStatus: String(paymentStatus).toUpperCase() as PaymentStatus,
        }),
        ...(trackingCode !== undefined && { trackingCode: trackingCode || null }),
      },
    });

    res.json({
      success: true,
      message: "Order updated successfully.",
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};
