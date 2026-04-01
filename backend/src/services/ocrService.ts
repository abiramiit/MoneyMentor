import Tesseract from 'tesseract.js';
import fs from 'fs';
import path from 'path';

export interface OCRResult {
  amount: number | null;
  merchant: string;
  category: string;
  rawText: string;
  confidence: number;
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Food: ['zomato', 'swiggy', 'restaurant', 'cafe', 'food', 'pizza', 'burger', 'hotel', 'dhaba', 'lunch', 'dinner', 'breakfast', 'chai', 'coffee'],
  Travel: ['uber', 'ola', 'rapido', 'metro', 'bus', 'train', 'irctc', 'petrol', 'fuel', 'parking', 'toll', 'cab', 'auto'],
  Shopping: ['amazon', 'flipkart', 'myntra', 'ajio', 'mall', 'store', 'shop', 'market', 'meesho', 'nykaa'],
  Bills: ['electricity', 'water', 'gas', 'internet', 'broadband', 'mobile', 'recharge', 'bill', 'utility', 'airtel', 'jio', 'bsnl'],
  Healthcare: ['pharmacy', 'medical', 'hospital', 'clinic', 'doctor', 'medicine', 'apollo', 'medplus', 'health'],
  Entertainment: ['netflix', 'prime', 'hotstar', 'spotify', 'movie', 'cinema', 'pvr', 'inox', 'game'],
  EMIs: ['emi', 'loan', 'hdfc', 'icici', 'sbi', 'axis', 'kotak', 'bajaj finance'],
};

const detectCategory = (text: string): string => {
  const lower = text.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) return category;
  }
  return 'Other';
};

const extractAmount = (text: string): number | null => {
  // Match patterns like ₹250, Rs.250, INR 250, 250.00, ₹1,250
  const patterns = [
    /(?:₹|rs\.?|inr)\s*([0-9,]+(?:\.[0-9]{1,2})?)/gi,
    /(?:paid|amount|total|debit(?:ed)?|credit(?:ed)?)[:\s]+(?:₹|rs\.?|inr)?\s*([0-9,]+(?:\.[0-9]{1,2})?)/gi,
    /([0-9,]+(?:\.[0-9]{1,2})?)\s*(?:₹|rs\.?|inr)/gi,
  ];

  const amounts: number[] = [];
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const val = parseFloat(match[1].replace(/,/g, ''));
      if (val > 0 && val < 1000000) amounts.push(val);
    }
  }

  if (amounts.length === 0) return null;
  // Return the most prominent amount (largest that's not suspiciously big)
  return amounts.sort((a, b) => b - a)[0];
};

const extractMerchant = (text: string): string => {
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.length > 2 && l.length < 50);
  // First meaningful line is usually merchant name
  for (const line of lines.slice(0, 5)) {
    if (!/^\d/.test(line) && !/(?:₹|rs\.|inr|date|time|upi|ref)/i.test(line)) {
      return line.substring(0, 40);
    }
  }
  return 'Unknown Merchant';
};

export const processReceiptImage = async (imagePath: string): Promise<OCRResult> => {
  try {
    const { data } = await Tesseract.recognize(imagePath, 'eng', {
      logger: () => {},
    });

    const rawText = data.text;
    const confidence = data.confidence;
    const amount = extractAmount(rawText);
    const merchant = extractMerchant(rawText);
    const category = detectCategory(rawText);

    // Cleanup uploaded file
    if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);

    return { amount, merchant, category, rawText: rawText.substring(0, 500), confidence };
  } catch (error) {
    if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
    throw new Error(`OCR processing failed: ${error}`);
  }
};
