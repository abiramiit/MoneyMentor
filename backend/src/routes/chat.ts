import { Router, RequestHandler } from 'express';
import { chat, getChatHistory, getSessions } from '../controllers/chatController';
import { protect } from '../middleware/auth';

const router = Router();
router.use(protect);

router.post('/', chat as RequestHandler);
router.get('/sessions', getSessions as RequestHandler);
router.get('/:sessionId', getChatHistory as RequestHandler);

export default router;
