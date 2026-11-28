import { Router } from 'express';
import {
  handleCompleteProgress,
  handleGetProgress,
} from '../controllers/progressController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', handleGetProgress);
router.post('/complete', handleCompleteProgress);

export default router;
