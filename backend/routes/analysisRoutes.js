import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { analyzeProjectRequest } from '../ai/services/requirementAnalyzer.js';
import { requireAuth, requireSameOriginForCookies } from '../middleware/authMiddleware.js';
import { createBriefFromAnalysis } from '../services/briefService.js';

const router = express.Router();

const analyzeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many analysis requests. Please wait before trying again.' },
});

router.post('/', requireSameOriginForCookies, requireAuth, analyzeLimiter, async (req, res, next) => {
  try {
    const analysis = await analyzeProjectRequest(req.body?.requestText);
    const brief = createBriefFromAnalysis(req.user.id, analysis);
    return res.status(200).json({ analysis, brief });
  } catch (err) {
    return next(err);
  }
});

export default router;
