import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/db.js";

export const getCoupons = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: coupons });
  } catch (err) {
    next(err);
  }
};

export const createCoupon = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      code,
      discountPercent,
      discountAmount,
      minOrderAmount,
      maxDiscount,
      validUntil,
      usageLimit,
    } = req.body;

    if (!code || !validUntil) {
      res.status(400).json({
        success: false,
        message: "Coupon code and expiration date are required.",
      });
      return;
    }

    const coupon = await prisma.coupon.create({
      data: {
        code: String(code).trim().toUpperCase(),
        discountPercent: discountPercent ? Number(discountPercent) : null,
        discountAmount: discountAmount ? Number(discountAmount) : null,
        minOrderAmount: minOrderAmount ? Number(minOrderAmount) : 0,
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
        validUntil: new Date(validUntil),
        usageLimit: usageLimit ? Number(usageLimit) : null,
      },
    });

    res.status(201).json({
      success: true,
      message: "Coupon created successfully.",
      data: coupon,
    });
  } catch (err) {
    next(err);
  }
};

export const toggleCoupon = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, message: "Coupon not found." });
      return;
    }

    const updated = await prisma.coupon.update({
      where: { id },
      data: { isActive: !existing.isActive },
    });

    res.json({
      success: true,
      message: `Coupon ${updated.isActive ? "activated" : "paused"}.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteCoupon = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = String(req.params.id);
    await prisma.coupon.delete({ where: { id } });
    res.json({ success: true, message: "Coupon deleted successfully." });
  } catch (err) {
    next(err);
  }
};
