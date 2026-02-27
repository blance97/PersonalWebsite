import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

router.get('/', async (req, res) => {
  try {
    const pageVisits = await prisma.pageVisit.findMany({
      orderBy: {
        timestamp: 'desc',
      },
    });
    res.json(pageVisits);
  } catch (error) {
    console.error('Error fetching page visits:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as analyticsRouter };
