import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { analyzeTax } from '../services/aiService';
import TaxData from '../models/TaxData';
import pdfParse from 'pdf-parse';
import fs from 'fs';
import { safeNum } from '../utils/scoring';

export const getTaxData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const fy = String(req.query.fy || `${new Date().getFullYear() - 1}-${new Date().getFullYear()}`);
    const taxData = await TaxData.findOne({ userId: req.user!._id, financialYear: fy }).lean();
    res.json({ success: true, taxData });
  } catch (err) {
    console.error('[TAX] Fetch error:', err instanceof Error ? err.message : err);
    res.json({ success: true, taxData: null });
  }
};

export const saveTaxData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const analysis = await analyzeTax(req.body).catch(() => ({}));
    const taxData = await TaxData.findOneAndUpdate(
      { userId: req.user!._id, financialYear: req.body.financialYear || `${new Date().getFullYear() - 1}-${new Date().getFullYear()}` },
      { ...req.body, userId: req.user!._id, ...analysis },
      { upsert: true, new: true }
    );
    res.json({ success: true, taxData, analysis });
  } catch (err) {
    console.error('[TAX] Save error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Failed to save tax data' });
  }
};

export const uploadForm16 = async (req: AuthRequest, res: Response): Promise<void> => {
  const filePath = req.file?.path;
  try {
    if (!filePath) { res.status(400).json({ success: false, message: 'No file uploaded' }); return; }
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    const text = data.text || '';
    const salaryMatch = text.match(/gross salary[:\s]+([\d,]+)/i);
    const grossSalary = salaryMatch ? safeNum(salaryMatch[1].replace(/,/g, '')) : 0;

    res.json({ success: true, extractedText: text.substring(0, 2000), grossSalary, message: 'Form 16 parsed successfully' });
  } catch (err) {
    console.error('[TAX] Form16 error:', err instanceof Error ? err.message : err);
    if (filePath && fs.existsSync(filePath)) { try { fs.unlinkSync(filePath); } catch { /* ignore */ } }
    res.json({ success: true, extractedText: '', grossSalary: 0, message: 'Could not parse PDF — enter details manually' });
  }
};
