import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export const trackVisitMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let visitorId = req.cookies.visitor_id;

    if (!visitorId) {
      visitorId = uuidv4();
      res.cookie('visitor_id', visitorId, { maxAge: 365 * 24 * 60 * 60 * 1000, httpOnly: true });
    }

    const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '';
    const pageUrl = `${req.protocol}://${req.get('host')}${req.originalUrl}`;

    await prisma.visit.create({
      data: {
        visitorId,
        ipAddress,
        pageUrl,
      },
    });
  } catch (error) {
    console.error('Error tracking visit:', error);
  } finally {
    next();
  }
};
