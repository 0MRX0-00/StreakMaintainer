import { Router } from 'express';
import {
  handleCreateHabit,
  handleDeleteHabit,
  handleGetHabit,
  handleUpdateHabit,
} from '../controllers/habitController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', handleGetHabit);
router.post('/', handleCreateHabit);
router.put('/', handleUpdateHabit);
router.put('/:id', handleUpdateHabit);
router.delete('/', handleDeleteHabit);
router.delete('/:id', handleDeleteHabit);

export default router;
