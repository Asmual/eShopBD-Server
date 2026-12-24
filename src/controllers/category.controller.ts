import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/db.js";

export const getCategories = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    const formatted = categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      image: c.image,
      icon: c.icon,
      productCount: c._count.products,
    }));

    res.json({
      success: true,
      data: formatted,
    });
  } catch (err) {
    next(err);
  }
};

export const createCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { name, description, image, icon } = req.body;
    if (!name || !String(name).trim()) {
      res.status(400).json({ success: false, message: "Category name is required." });
      return;
    }
    const cleanName = String(name).trim();
    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const created = await prisma.category.create({
      data: {
        name: cleanName,
        slug,
        description: description ? String(description).trim() : null,
        image: image ? String(image).trim() : null,
        icon: icon ? String(icon).trim() : null,
      },
    });

    res.status(201).json({
      success: true,
      message: "Category created successfully.",
      data: created,
    });
  } catch (err) {
    next(err);
  }
};

export const toggleCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, message: "Category not found." });
      return;
    }
    const updated = await prisma.category.update({
      where: { id },
      data: { isActive: !existing.isActive },
    });
    res.json({
      success: true,
      message: `Category ${updated.isActive ? "activated" : "hidden"}.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = String(req.params.id);
    await prisma.category.delete({ where: { id } });
    res.json({ success: true, message: "Category deleted successfully." });
  } catch (err) {
    next(err);
  }
};
