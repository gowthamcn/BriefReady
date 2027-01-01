import express from 'express';
import { requireAuth, requireSameOriginForCookies } from '../middleware/authMiddleware.js';
import {
  finaliseBrief,
  getBriefById,
  listBriefsForUser,
  saveBriefVersion,
  softDeleteBrief,
  updateBrief,
} from '../services/briefService.js';

const router = express.Router();

router.use(requireAuth);

router.get('/', (req, res, next) => {
  try {
    const briefs = listBriefsForUser(req.user.id, { deleted: false });
    return res.status(200).json({ briefs });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', (req, res, next) => {
  try {
    const brief = getBriefById(req.user.id, req.params.id);
    return res.status(200).json({ brief });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', requireSameOriginForCookies, (req, res, next) => {
  try {
    const brief = updateBrief(req.user.id, req.params.id, req.body ?? {});
    return res.status(200).json({ brief, message: 'Brief saved.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/versions', requireSameOriginForCookies, (req, res, next) => {
  try {
    const brief = saveBriefVersion(req.user.id, req.params.id, req.body ?? {});
    return res.status(201).json({
      brief,
      message: `Saved version v${brief.current_version}.`,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/finalise', requireSameOriginForCookies, (req, res, next) => {
  try {
    const brief = finaliseBrief(req.user.id, req.params.id, req.body ?? {});
    return res.status(200).json({
      brief,
      message: `Project brief finalised as version v${brief.current_version}.`,
    });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requireSameOriginForCookies, (req, res, next) => {
  try {
    const result = softDeleteBrief(req.user.id, req.params.id);
    return res.status(200).json({ ...result, message: 'Brief moved to Trash.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
