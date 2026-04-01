import { Router, RequestHandler } from 'express';
import multer from 'multer';
import { scanBill, scanAndSave } from '../controllers/ocrController';
import { protect } from '../middleware/auth';

const upload = multer({ dest: 'uploads/', limits: { fileSize: 10 * 1024 * 1024 } });
const router = Router();
router.use(protect);

router.post('/scan', upload.single('bill'), scanBill as RequestHandler);
router.post('/scan-save', upload.single('bill'), scanAndSave as RequestHandler);

export default router;
