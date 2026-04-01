import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import PortfolioHolding from '../models/PortfolioHolding';
import { parseCAMSStatement, parseKFintechStatement, calculateXIRR } from '../services/portfolioService';
import { openai, AI_MODEL } from '../config/ai';
import fs from 'fs';

export const getPortfolio = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const holdings = await PortfolioHolding.find({ userId: req.user!._id });
    const totalInvested = holdings.reduce((sum, h) => sum + h.investedAmount, 0);
    const totalCurrentValue = holdings.reduce((sum, h) => sum + h.currentValue, 0);
    const totalGains = totalCurrentValue - totalInvested;
    const returnsPercent = totalInvested > 0 ? (totalGains / totalInvested) * 100 : 0;

    const categoryAllocation = holdings.reduce((acc, h) => {
      acc[h.category] = (acc[h.category] || 0) + h.currentValue;
      return acc;
    }, {} as Record<string, number>);

    res.json({ success: true, holdings, summary: { totalInvested, totalCurrentValue, totalGains, returnsPercent, categoryAllocation } });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch portfolio' });
  }
};

export const uploadStatement = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) { res.status(400).json({ success: false, message: 'No file uploaded' }); return; }
    const { source } = req.body as { source: 'cams' | 'kfintech' };
    const buffer = fs.readFileSync(req.file.path);
    fs.unlinkSync(req.file.path);

    const transactions = source === 'cams'
      ? await parseCAMSStatement(buffer)
      : await parseKFintechStatement(buffer);

    const holdingsMap = new Map<string, { units: number; invested: number; transactions: { date: Date; amount: number }[] }>();

    for (const txn of transactions) {
      const key = `${txn.fundName}-${txn.folioNumber}`;
      if (!holdingsMap.has(key)) holdingsMap.set(key, { units: 0, invested: 0, transactions: [] });
      const holding = holdingsMap.get(key)!;
      if (txn.type === 'purchase') {
        holding.units += txn.units;
        holding.invested += txn.amount;
        holding.transactions.push({ date: txn.date, amount: -txn.amount });
      } else {
        holding.units -= txn.units;
        holding.transactions.push({ date: txn.date, amount: txn.amount });
      }
    }

    await PortfolioHolding.deleteMany({ userId: req.user!._id, source });

    const holdings = [];
    for (const [key, data] of holdingsMap.entries()) {
      const [fundName, folioNumber] = key.split('-');
      const currentNav = transactions.find((t) => t.fundName === fundName)?.nav || 10;
      const currentValue = data.units * currentNav;
      const cashflows = [...data.transactions, { date: new Date(), amount: currentValue }];
      const xirr = calculateXIRR(cashflows) * 100;

      const holding = await PortfolioHolding.create({
        userId: req.user!._id,
        fundName,
        folioNumber,
        units: data.units,
        avgNav: data.units > 0 ? data.invested / data.units : 0,
        currentNav,
        investedAmount: data.invested,
        currentValue,
        xirr: isFinite(xirr) ? xirr : 0,
        source,
        category: 'equity',
      });
      holdings.push(holding);
    }

    res.json({ success: true, holdings, message: `Parsed ${holdings.length} fund holdings` });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to parse statement' });
  }
};

export const getAIRebalancing = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const holdings = await PortfolioHolding.find({ userId: req.user!._id });
    const portfolioSummary = holdings.map((h) => ({
      fund: h.fundName,
      value: h.currentValue,
      xirr: h.xirr,
      expenseRatio: h.expenseRatio,
    }));

    const response = await openai.chat.completions.create({
      model: AI_MODEL,
      messages: [{
        role: 'user',
        content: `Analyze this mutual fund portfolio and provide rebalancing recommendations:\n${JSON.stringify(portfolioSummary, null, 2)}\n\nProvide: 1) Fund overlap analysis 2) Expense ratio concerns 3) Rebalancing suggestions 4) Funds to exit/add`,
      }],
      max_tokens: 800,
    });

    res.json({ success: true, analysis: response.choices[0].message.content });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to generate analysis' });
  }
};
