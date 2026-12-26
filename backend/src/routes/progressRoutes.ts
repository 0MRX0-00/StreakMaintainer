import { Router } from 'express';
import {
  handleCompleteProgress,
  handleGetHistory,
  handleGetProgress,
  handleUncompleteProgress,
} from '../controllers/progressController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', handleGetProgress);
router.post('/complete', handleCompleteProgress);
router.post('/uncomplete', handleUncompleteProgress);
router.get('/history', handleGetHistory);

export default router;
