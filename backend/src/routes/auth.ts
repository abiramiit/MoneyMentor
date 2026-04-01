import { Router, RequestHandler } from 'express';
import passport from 'passport';
import { register, login, googleCallback, getMe, updateProfile, completeOnboarding } from '../controllers/authController';
import { protect } from '../middleware/auth';

const router = Router();

router.post('/register', register as RequestHandler);
router.post('/login', login as RequestHandler);
router.get('/me', protect, getMe as RequestHandler);
router.put('/profile', protect, updateProfile as RequestHandler);
router.post('/onboarding', protect, completeOnboarding as RequestHandler);
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }));
router.get('/google/callback', passport.authenticate('google', { session: false }), googleCallback as RequestHandler);

export default router;
