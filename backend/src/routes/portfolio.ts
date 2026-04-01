import { Router, RequestHandler } from 'express';
import multer from 'multer';
import { getPortfolio, uploadStatement, getAIRebalancing } from '../controllers/portfolioController';
import { protect } from '../middleware/auth';

const upload = multer({ dest: 'uploads/' });
const router = Router();
router.use(protect);

router.get('/', getPortfolio as RequestHandler);
router.post('/upload', upload.single('statement'), uploadStatement as RequestHandler);
router.get('/rebalancing', getAIRebalancing as RequestHandler);

export default router;
