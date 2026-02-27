import { PrismaClient } from '@prisma/client';
import { Request, Response, NextFunction } from 'express';

const prisma = new PrismaClient();

export const pageVisitTracker = async (req: Request, res: Response, next: NextFunction) => {
  const excludedPaths = ['/api/analytics'];
  if (excludedPaths.includes(req.path)) {
    return next();
  }

  try {
    await prisma.pageVisit.create({
      data: {
        pageUrl: req.originalUrl,
      },
    });
  } catch (error) {
    console.error('Error tracking page visit:', error);
  } finally {
    next();
  }
};
