import { Router, RequestHandler } from 'express';
import multer from 'multer';
import { getTaxData, saveTaxData, uploadForm16 } from '../controllers/taxController';
import { protect } from '../middleware/auth';

const upload = multer({ dest: 'uploads/' });
const router = Router();
router.use(protect);

router.get('/', getTaxData as RequestHandler);
router.post('/', saveTaxData as RequestHandler);
router.post('/upload-form16', upload.single('form16'), uploadForm16 as RequestHandler);

export default router;
