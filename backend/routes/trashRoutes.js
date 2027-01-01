import express from 'express';
import { requireAuth, requireSameOriginForCookies } from '../middleware/authMiddleware.js';
import {
  emptyUserTrash,
  listBriefsForUser,
  permanentlyDeleteBrief,
  restoreBrief,
} from '../services/briefService.js';

const router = express.Router();

router.use(requireAuth);

router.get('/', (req, res, next) => {
  try {
    const briefs = listBriefsForUser(req.user.id, { deleted: true });
    return res.status(200).json({ briefs });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/restore', requireSameOriginForCookies, (req, res, next) => {
  try {
    const brief = restoreBrief(req.user.id, req.params.id);
    return res.status(200).json({ brief, message: 'Brief restored to My Briefs.' });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requireSameOriginForCookies, (req, res, next) => {
  try {
    permanentlyDeleteBrief(req.user.id, req.params.id);
    return res.status(200).json({ message: 'Brief permanently deleted.' });
  } catch (err) {
    return next(err);
  }
});

router.delete('/', requireSameOriginForCookies, (req, res, next) => {
  try {
    emptyUserTrash(req.user.id);
    return res.status(200).json({ message: 'Trash emptied.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
