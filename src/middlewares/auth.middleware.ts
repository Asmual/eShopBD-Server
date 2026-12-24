import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../config/db.js";
import { ENV } from "../config/env.js";

export type AppRole = "ADMIN" | "CUSTOMER" | "SELLER";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: AppRole;
  source: "better-auth" | "jwt";
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const normalizeRole = (raw?: string | null): AppRole => {
  const upper = (raw || "CUSTOMER").toUpperCase();
  if (upper === "ADMIN") return "ADMIN";
  if (upper === "SELLER") return "SELLER";
  return "CUSTOMER";
};

const extractToken = (req: Request): string | null => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  const cookies = req.cookies || {};
  return (
    cookies["better-auth.session_token"] ||
    cookies["__Secure-better-auth.session_token"] ||
    cookies["token"] ||
    null
  );
};

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = extractToken(req);

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Authentication required. Please sign in.",
      });
      return;
    }

    // 1. Check Better Auth session table
    const session = await prisma.betterSession.findUnique({
      where: { token },
      include: { user: true },
    });

    if (session && session.expiresAt > new Date()) {
      req.user = {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role: normalizeRole(session.user.role),
        source: "better-auth",
      };
      next();
      return;
    }

    // 2. Fallback to JWT token verification
    try {
      const decoded = jwt.verify(token, ENV.JWT_ACCESS_SECRET) as {
        id: string;
        email: string;
        name?: string;
        role?: string;
      };
      req.user = {
        id: decoded.id,
        email: decoded.email,
        name: decoded.name || decoded.email.split("@")[0],
        role: normalizeRole(decoded.role),
        source: "jwt",
      };
      next();
      return;
    } catch {
      res.status(401).json({
        success: false,
        message: "Invalid or expired session token.",
      });
      return;
    }
  } catch (err) {
    next(err);
  }
};

export const requireRole = (...allowedRoles: AppRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission for this action.",
      });
      return;
    }

    next();
  };
};
