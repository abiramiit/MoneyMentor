// Safe number coercion — never returns NaN or undefined
export const safeNum = (val: unknown, fallback = 0): number => {
  const n = Number(val);
  return isFinite(n) ? n : fallback;
};

// Safe division — never divides by zero
export const safeDivide = (a: number, b: number, fallback = 0): number =>
  b === 0 ? fallback : a / b;

// Clamp value between min and max
export const clamp = (val: number, min = 0, max = 100): number =>
  Math.min(max, Math.max(min, val));

// Safe score calculation — all inputs sanitised, no crash possible
export const calcScore = (params: {
  monthlyIncome?: unknown;
  monthlyExpenses?: unknown;
  totalInvested?: unknown;
  liquidAssets?: unknown;
  emiExpenses?: unknown;
  investmentCategories?: unknown;
  hasTaxSavingInvestments?: unknown;
  hasInsurance?: unknown;
}): {
  overallScore: number;
  scores: Record<string, number>;
  suggestions: string[];
} => {
  const income = safeNum(params.monthlyIncome);
  const expenses = safeNum(params.monthlyExpenses);
  const totalInvested = safeNum(params.totalInvested);
  const liquidAssets = safeNum(params.liquidAssets);
  const emiExpenses = safeNum(params.emiExpenses);
  const categories = Array.isArray(params.investmentCategories) ? params.investmentCategories.length : 0;
  const hasTax = Boolean(params.hasTaxSavingInvestments);
  const hasIns = Boolean(params.hasInsurance);

  const emergencyTarget = Math.max(expenses * 6, 1);
  const emergencyFund = clamp(safeDivide(liquidAssets, emergencyTarget) * 100);
  const insurance = hasIns ? 70 : 30;
  const debtHealth = clamp(100 - safeDivide(emiExpenses, Math.max(income, 1)) * 200);
  const diversification = clamp(categories * 20);
  const taxEfficiency = hasTax ? 80 : 40;
  const retirement = income > 0 ? clamp(safeDivide(totalInvested, income * 120) * 100) : 0;

  const overall = Math.round(
    emergencyFund * 0.2 + insurance * 0.15 + debtHealth * 0.2 +
    diversification * 0.2 + taxEfficiency * 0.1 + retirement * 0.15
  );

  const suggestions: string[] = [];
  if (emergencyFund < 60) suggestions.push(`Build emergency fund to ₹${(emergencyTarget).toLocaleString('en-IN')} (6 months expenses)`);
  if (insurance < 60) suggestions.push('Get term life and health insurance coverage');
  if (debtHealth < 60) suggestions.push('Reduce EMI burden — aim for less than 30% of income');
  if (diversification < 60) suggestions.push('Diversify across equity, debt, and gold');
  if (taxEfficiency < 60) suggestions.push('Invest in PPF, ELSS, NPS for 80C benefits');
  if (retirement < 60) suggestions.push('Increase SIP contributions for retirement');

  return {
    overallScore: clamp(overall, 0, 100),
    scores: {
      emergencyFund: Math.round(emergencyFund),
      insurance: Math.round(insurance),
      debtHealth: Math.round(debtHealth),
      investmentDiversification: Math.round(diversification),
      taxEfficiency: Math.round(taxEfficiency),
      retirementReadiness: Math.round(retirement),
    },
    suggestions,
  };
};
