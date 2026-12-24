import { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/db.js";

export const getAllUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { role, search, limit = "50", page = "1" } = req.query;
    const take = Math.min(Math.max(parseInt(String(limit), 10) || 50, 1), 100);
    const skip = (Math.max(parseInt(String(page), 10) || 1, 1) - 1) * take;

    const where: Prisma.BetterUserWhereInput = {};

    if (role && role !== "ALL") {
      where.role = { equals: String(role).toUpperCase(), mode: "insensitive" };
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ];
    }

    const [total, users] = await Promise.all([
      prisma.betterUser.count({ where }),
      prisma.betterUser.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          emailVerified: true,
          image: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    res.json({
      success: true,
      data: users.map((u) => ({
        ...u,
        role: (u.role || "CUSTOMER").toUpperCase(),
      })),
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

export const updateUserRole = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = String(req.params.id);
    const nextRole = String(req.body.role || "").toUpperCase();

    if (!["ADMIN", "CUSTOMER"].includes(nextRole)) {
      res.status(400).json({
        success: false,
        message: "Role must be either ADMIN or CUSTOMER.",
      });
      return;
    }

    const existing = await prisma.betterUser.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, message: "User not found." });
      return;
    }

    const updated = await prisma.betterUser.update({
      where: { id },
      data: { role: nextRole },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
      },
    });

    // Keep legacy users table in sync if record exists
    await prisma.user.updateMany({
      where: { email: existing.email },
      data: { role: nextRole as "ADMIN" | "CUSTOMER" },
    });

    res.json({
      success: true,
      message: `User role updated to ${nextRole}.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

export const getMyProfile = async (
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

    const [authUser, appUser] = await Promise.all([
      prisma.betterUser.findUnique({
        where: { email },
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          role: true,
          emailVerified: true,
          createdAt: true,
        },
      }),
      prisma.user.findUnique({
        where: { email },
        include: { profile: true },
      }),
    ]);

    res.json({
      success: true,
      data: {
        id: authUser?.id || req.user?.id,
        name: appUser?.profile?.fullName || authUser?.name || req.user?.name,
        email,
        phone: appUser?.phone || "",
        image: appUser?.profile?.avatar || authUser?.image || null,
        role: (authUser?.role || req.user?.role || "CUSTOMER").toUpperCase(),
        emailVerified: authUser?.emailVerified ?? false,
        address: appUser?.profile?.address || "",
        city: appUser?.profile?.city || "",
        district: appUser?.profile?.district || "",
        postalCode: appUser?.profile?.postalCode || "",
        createdAt: authUser?.createdAt || appUser?.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateMyProfile = async (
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

    const { name, phone, address, city, district, postalCode } = req.body;

    if (name) {
      await prisma.betterUser.updateMany({
        where: { email },
        data: { name: String(name).trim() },
      });
    }

    const appUser = await prisma.user.findUnique({ where: { email } });
    if (appUser) {
      if (phone !== undefined) {
        await prisma.user.update({
          where: { id: appUser.id },
          data: { phone: phone ? String(phone).trim() : null },
        });
      }

      await prisma.profile.upsert({
        where: { userId: appUser.id },
        update: {
          ...(name && { fullName: String(name).trim() }),
          ...(address !== undefined && { address: String(address).trim() }),
          ...(city !== undefined && { city: String(city).trim() }),
          ...(district !== undefined && { district: String(district).trim() }),
          ...(postalCode !== undefined && { postalCode: String(postalCode).trim() }),
        },
        create: {
          userId: appUser.id,
          fullName: String(name || req.user?.name || "Shopper").trim(),
          address: address ? String(address).trim() : null,
          city: city ? String(city).trim() : null,
          district: district ? String(district).trim() : null,
          postalCode: postalCode ? String(postalCode).trim() : null,
        },
      });
    }

    res.json({
      success: true,
      message: "Profile updated successfully.",
    });
  } catch (err) {
    next(err);
  }
};
