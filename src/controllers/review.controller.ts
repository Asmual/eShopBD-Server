import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/db.js";

export const getAllReviews = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            email: true,
            profile: { select: { fullName: true } },
          },
        },
        product: {
          select: { id: true, name: true, slug: true },
        },
      },
    });

    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
};

export const getMyReviews = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const email = req.user?.email;
    if (!email) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const appUser = await prisma.user.findUnique({ where: { email } });
    if (!appUser) {
      res.json({ success: true, data: [] });
      return;
    }

    const reviews = await prisma.review.findMany({
      where: { userId: appUser.id },
      orderBy: { createdAt: "desc" },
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
    });

    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
};

export const deleteReview = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = String(req.params.id);
    await prisma.review.delete({ where: { id } });
    res.json({ success: true, message: "Review removed." });
  } catch (err) {
    next(err);
  }
};
