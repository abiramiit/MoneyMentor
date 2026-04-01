import { openai, AI_MODEL } from '../config/ai';
import User from '../models/User';
import Expense from '../models/Expense';
import Investment from '../models/Investment';
import Goal from '../models/Goal';
import { getCache, setCache } from '../utils/cache';

const NO_KEY_MSG = `⚠️ AI not configured. Add OPENAI_API_KEY to backend/.env\n\nGet a key at: https://platform.openai.com/api-keys`;
const hasAI = () => process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key';

const SYSTEM_PROMPT = `You are an expert Indian personal finance mentor. Help with expenses, investments (SIP/ELSS/PPF/NPS), tax (80C/80D/HRA), FIRE planning, and insurance. Be concise and actionable. When users mention expenses, extract: {"action":"log_expense","amount":number,"category":"Food|Travel|Rent|Bills|Shopping|Investments|EMIs|Insurance|Healthcare|Entertainment|Education|Other","description":string}`;

// Fetch user context once, cache for 5 minutes
const getUserContext = async (userId: string): Promise<string> => {
  const cacheKey = `ctx:${userId}`;
  const cached = getCache<string>(cacheKey);
  if (cached) return cached;

  // All DB calls in parallel
  const [user, expenses, investments, goals] = await Promise.all([
    User.findById(userId).select('name age monthlyIncome riskProfile city dependents').lean(),
    Expense.find({ userId }).sort({ date: -1 }).limit(5).select('amount category').lean(),
    Investment.find({ userId, isActive: true }).select('amount currentValue').lean(),
    Goal.find({ userId }).select('title').lean(),
  ]);

  const totalInvested = investments.reduce((s, i) => s + i.amount, 0);
  const totalValue = investments.reduce((s, i) => s + i.currentValue, 0);
  const recentSpend = expenses.reduce((s, e) => s + e.amount, 0);

  const ctx = `User: ${(user as any)?.name}, Age: ${(user as any)?.age}, Income: ₹${(user as any)?.monthlyIncome?.toLocaleString('en-IN')}, Risk: ${(user as any)?.riskProfile}, City: ${(user as any)?.city}. Portfolio: ₹${totalValue.toLocaleString('en-IN')} (invested ₹${totalInvested.toLocaleString('en-IN')}). Recent spend: ₹${recentSpend.toLocaleString('en-IN')}. Goals: ${goals.map((g: any) => g.title).join(', ')}`;

  setCache(cacheKey, ctx, 300);
  return ctx;
};

export const detectExpenseFromText = async (text: string): Promise<{ amount: number; category: string; description: string } | null> => {
  if (!hasAI()) return null;

  // Rule-based fast path — no AI call needed for simple patterns
  const amountMatch = text.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:,\d+)*(?:\.\d{1,2})?)/i);
  if (!amountMatch) return null;

  const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  const lower = text.toLowerCase();
  const category =
    /food|lunch|dinner|breakfast|zomato|swiggy|restaurant|cafe/.test(lower) ? 'Food' :
    /uber|ola|petrol|fuel|metro|bus|train|cab/.test(lower) ? 'Travel' :
    /rent|pg|hostel/.test(lower) ? 'Rent' :
    /electricity|water|gas|internet|mobile|recharge|bill/.test(lower) ? 'Bills' :
    /amazon|flipkart|shopping|mall|clothes/.test(lower) ? 'Shopping' :
    /sip|mutual|invest|elss|ppf|nps/.test(lower) ? 'Investments' :
    /emi|loan/.test(lower) ? 'EMIs' :
    /insurance|lic|premium/.test(lower) ? 'Insurance' :
    /doctor|hospital|medicine|pharmacy/.test(lower) ? 'Healthcare' :
    /movie|netflix|spotify|game|entertainment/.test(lower) ? 'Entertainment' : 'Other';

  const description = text.replace(/(?:₹|rs\.?|inr)?\s*\d+(?:,\d+)*(?:\.\d{1,2})?/gi, '').trim().substring(0, 60) || category;

  return { amount, category, description };
};

export const generateAIResponse = async (
  userId: string,
  userMessage: string,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[]
): Promise<string> => {
  if (!hasAI()) return NO_KEY_MSG;

  const userContext = await getUserContext(userId);

  const response = await openai.chat.completions.create({
    model: AI_MODEL,
    messages: [
      { role: 'system', content: `${SYSTEM_PROMPT}\n\nContext: ${userContext}` },
      ...conversationHistory.slice(-8), // limit history to 8 messages
      { role: 'user', content: userMessage },
    ],
    max_tokens: 600,
    temperature: 0.7,
  });

  return response.choices[0].message.content || 'Could not generate response. Please try again.';
};

export const generateFirePlan = async (userId: string): Promise<Record<string, unknown>> => {
  // Cache FIRE plan for 10 minutes — expensive to compute
  const cacheKey = `fire:${userId}`;
  const cached = getCache<Record<string, unknown>>(cacheKey);
  if (cached) return cached;

  const [user, investments, goals] = await Promise.all([
    User.findById(userId).select('age monthlyIncome monthlyExpenses riskProfile').lean(),
    Investment.find({ userId, isActive: true }).select('currentValue').lean(),
    Goal.find({ userId }).select('title').lean(),
  ]);

  const u = user as any;
  const totalInvested = investments.reduce((s: number, i: any) => s + i.currentValue, 0);
  const monthlySavings = (u?.monthlyIncome || 0) - (u?.monthlyExpenses || 0);
  const yearsToRetirement = 60 - (u?.age || 30);
  const expectedReturn = u?.riskProfile === 'aggressive' ? 0.14 : u?.riskProfile === 'moderate' ? 0.12 : 0.10;
  const retirementCorpus = (u?.monthlyExpenses || 0) * 12 * Math.pow(1.06, yearsToRetirement) * 25;
  const fvCurrent = totalInvested * Math.pow(1 + expectedReturn, yearsToRetirement);
  const additionalNeeded = Math.max(0, retirementCorpus - fvCurrent);
  const monthlyRate = expectedReturn / 12;
  const months = yearsToRetirement * 12;
  const requiredSIP = additionalNeeded > 0 ? (additionalNeeded * monthlyRate) / (Math.pow(1 + monthlyRate, months) - 1) : 0;

  const milestones = [];
  for (let yr = 5; yr <= Math.min(yearsToRetirement, 30); yr += 5) {
    milestones.push({
      year: new Date().getFullYear() + yr,
      portfolioValue: Math.round(totalInvested * Math.pow(1 + expectedReturn, yr) + requiredSIP * 12 * ((Math.pow(1 + expectedReturn, yr) - 1) / expectedReturn)),
    });
  }

  let aiAdvice = 'Add your OpenAI API key for personalized AI advice.';
  if (hasAI()) {
    try {
      const res = await openai.chat.completions.create({
        model: AI_MODEL,
        messages: [{ role: 'user', content: `FIRE plan for Indian user: Age ${u?.age}, Income ₹${u?.monthlyIncome?.toLocaleString('en-IN')}/mo, Savings ₹${monthlySavings.toLocaleString('en-IN')}/mo, Portfolio ₹${totalInvested.toLocaleString('en-IN')}, Required SIP ₹${Math.round(requiredSIP).toLocaleString('en-IN')}/mo, Risk: ${u?.riskProfile}. Give 5 bullet points: asset allocation, 2 fund recommendations, insurance gap, emergency fund, key milestone. Be concise.` }],
        max_tokens: 400,
      });
      aiAdvice = res.choices[0].message.content || aiAdvice;
    } catch { /* use default */ }
  }

  const result = {
    retirementCorpus: Math.round(retirementCorpus),
    currentPortfolio: Math.round(totalInvested),
    requiredSIP: Math.round(requiredSIP),
    yearsToRetirement,
    monthlySavings,
    milestones,
    aiAdvice,
    assetAllocation: u?.riskProfile === 'aggressive' ? { equity: 80, debt: 15, gold: 5 } : u?.riskProfile === 'moderate' ? { equity: 65, debt: 25, gold: 10 } : { equity: 40, debt: 50, gold: 10 },
  };

  setCache(cacheKey, result, 600);
  return result;
};

export const generateFinancialHealthScore = async (userId: string): Promise<Record<string, unknown>> => {
  const cacheKey = `score:${userId}`;
  const cached = getCache<Record<string, unknown>>(cacheKey);
  if (cached) return cached;

  const [user, investments, expenses] = await Promise.all([
    User.findById(userId).select('monthlyIncome').lean(),
    Investment.find({ userId, isActive: true }).select('currentValue type category').lean(),
    Expense.find({ userId, date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }).select('amount category').lean(),
  ]);

  const u = user as any;
  const monthlyIncome = u?.monthlyIncome || 0;
  const monthlyExpenses = expenses.reduce((s: number, e: any) => s + e.amount, 0);
  const totalInvested = investments.reduce((s: number, i: any) => s + i.currentValue, 0);
  const liquidAssets = investments.filter((i: any) => ['fd', 'bonds', 'other'].includes(i.type)).reduce((s: number, i: any) => s + i.currentValue, 0);
  const emiExpenses = expenses.filter((e: any) => e.category === 'EMIs').reduce((s: number, e: any) => s + e.amount, 0);
  const categories = [...new Set(investments.map((i: any) => i.category))];

  const emergencyTarget = monthlyExpenses * 6 || 1;
  const emergencyFundScore = Math.min(100, (liquidAssets / emergencyTarget) * 100);
  const insuranceScore = investments.some((i: any) => i.type === 'other') ? 70 : 30;
  const debtHealthScore = Math.max(0, 100 - (monthlyIncome > 0 ? (emiExpenses / monthlyIncome) * 200 : 0));
  const investmentDiversificationScore = Math.min(100, categories.length * 20);
  const taxEfficiencyScore = investments.some((i: any) => ['ppf', 'nps'].includes(i.type)) ? 80 : 40;
  const retirementReadinessScore = monthlyIncome > 0 ? Math.min(100, (totalInvested / (monthlyIncome * 120)) * 100) : 0;

  const overallScore = Math.round(emergencyFundScore * 0.2 + insuranceScore * 0.15 + debtHealthScore * 0.2 + investmentDiversificationScore * 0.2 + taxEfficiencyScore * 0.1 + retirementReadinessScore * 0.15);

  const suggestions: string[] = [];
  if (emergencyFundScore < 60) suggestions.push(`Build emergency fund to ₹${(emergencyTarget).toLocaleString('en-IN')} (6 months expenses)`);
  if (insuranceScore < 60) suggestions.push('Get term life and health insurance coverage');
  if (debtHealthScore < 60) suggestions.push('Reduce EMI burden — aim for less than 30% of income');
  if (investmentDiversificationScore < 60) suggestions.push('Diversify across equity, debt, and gold');
  if (taxEfficiencyScore < 60) suggestions.push('Invest in PPF, ELSS, NPS for 80C benefits');
  if (retirementReadinessScore < 60) suggestions.push('Increase SIP contributions for retirement');

  const result = {
    overallScore,
    scores: {
      emergencyFund: Math.round(emergencyFundScore),
      insurance: Math.round(insuranceScore),
      debtHealth: Math.round(debtHealthScore),
      investmentDiversification: Math.round(investmentDiversificationScore),
      taxEfficiency: Math.round(taxEfficiencyScore),
      retirementReadiness: Math.round(retirementReadinessScore),
    },
    suggestions,
  };

  setCache(cacheKey, result, 300);
  return result;
};

export const analyzeTax = async (taxData: Record<string, unknown>): Promise<Record<string, unknown>> => {
  const grossSalary = (taxData.grossSalary as number) || 0;
  const d = (taxData.deductions as Record<string, number>) || {};

  const c80C = Math.min(150000, (d.section80C || 0) + (d.elss || 0) + (d.ppf || 0) + (d.lifeInsurance || 0));
  const c80D = Math.min(25000, d.section80D || 0);
  const nps = Math.min(50000, d.nps || 0);
  const hl = Math.min(200000, d.homeLoanInterest || 0);
  const hra = d.hraExemption || 0;

  const taxableOld = Math.max(0, grossSalary - c80C - c80D - nps - hl - hra - 50000);
  const taxableNew = Math.max(0, grossSalary - 75000);

  const calcTax = (inc: number, regime: 'old' | 'new'): number => {
    if (regime === 'new') {
      if (inc <= 300000) return 0;
      if (inc <= 700000) return (inc - 300000) * 0.05;
      if (inc <= 1000000) return 20000 + (inc - 700000) * 0.10;
      if (inc <= 1200000) return 50000 + (inc - 1000000) * 0.15;
      if (inc <= 1500000) return 80000 + (inc - 1200000) * 0.20;
      return 140000 + (inc - 1500000) * 0.30;
    }
    if (inc <= 250000) return 0;
    if (inc <= 500000) return (inc - 250000) * 0.05;
    if (inc <= 1000000) return 12500 + (inc - 500000) * 0.20;
    return 112500 + (inc - 1000000) * 0.30;
  };

  const taxOld = Math.round(calcTax(taxableOld, 'old') * 1.04);
  const taxNew = Math.round(calcTax(taxableNew, 'new') * 1.04);

  return {
    taxOldRegime: taxOld,
    taxNewRegime: taxNew,
    recommendedRegime: taxOld <= taxNew ? 'old' : 'new',
    taxSavings: Math.abs(taxOld - taxNew),
    taxableIncomeOld: Math.round(taxableOld),
    taxableIncomeNew: Math.round(taxableNew),
    missingDeductions: {
      section80C: Math.max(0, 150000 - c80C),
      section80D: Math.max(0, 25000 - c80D),
      nps: Math.max(0, 50000 - nps),
    },
    suggestions: [
      150000 - c80C > 0 ? `Invest ₹${(150000 - c80C).toLocaleString('en-IN')} more in 80C (ELSS/PPF/LIC)` : null,
      25000 - c80D > 0 ? `Get health insurance to claim ₹${(25000 - c80D).toLocaleString('en-IN')} under 80D` : null,
      50000 - nps > 0 ? `Invest ₹${(50000 - nps).toLocaleString('en-IN')} in NPS for 80CCD(1B)` : null,
    ].filter(Boolean),
  };
};
