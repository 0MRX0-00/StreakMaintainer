import { Router } from 'express';
import {
  deleteAccount,
  forgotPassword,
  login,
  me,
  register,
  resetPassword,
  updatePreferences,
} from '../controllers/authController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

router.get('/me', requireAuth, me);
router.put('/preferences', requireAuth, updatePreferences);
router.delete('/account', requireAuth, deleteAccount);

export default router;
