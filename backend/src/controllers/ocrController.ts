import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { processReceiptImage } from '../services/ocrService';
import Expense from '../models/Expense';

export const scanBill = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) { res.status(400).json({ success: false, message: 'No image uploaded' }); return; }
    const result = await processReceiptImage(req.file.path);
    res.json({ success: true, result });
  } catch {
    res.status(500).json({ success: false, message: 'OCR processing failed' });
  }
};

export const scanAndSave = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) { res.status(400).json({ success: false, message: 'No image uploaded' }); return; }
    const result = await processReceiptImage(req.file.path);
    if (!result.amount) { res.status(422).json({ success: false, message: 'Could not extract amount from image', result }); return; }
    const expense = await Expense.create({
      userId: req.user!._id,
      amount: result.amount,
      category: result.category,
      description: result.merchant,
      date: new Date(),
      aiDetected: true,
      paymentMethod: 'upi',
    });
    res.json({ success: true, expense, ocrResult: result });
  } catch {
    res.status(500).json({ success: false, message: 'Scan and save failed' });
  }
};
