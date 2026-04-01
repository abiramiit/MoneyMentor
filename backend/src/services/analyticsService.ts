import Expense from '../models/Expense';
import Investment from '../models/Investment';
import User from '../models/User';
import AIInsight from '../models/AIInsight';
import RiskAlert from '../models/RiskAlert';
import FinancialStreak from '../models/FinancialStreak';
import { openai, AI_MODEL } from '../config/ai';
import mongoose from 'mongoose';

const hasAI = () => process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key';

// ── Behaviour Analytics ──────────────────────────────────────────────────────

export const analyzeSpendingBehaviour = async (userId: string) => {
  const now = new Date();
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

  const [thisMonthExp, lastMonthExp, user] = await Promise.all([
    Expense.find({ userId, date: { $gte: thisMonth } }),
    Expense.find({ userId, date: { $gte: lastMonth, $lte: lastMonthEnd } }),
    User.findById(userId),
  ]);

  const thisTotal = thisMonthExp.reduce((s, e) => s + e.amount, 0);
  const lastTotal = lastMonthExp.reduce((s, e) => s + e.amount, 0);
  const monthlyIncome = user?.monthlyIncome || 0;

  // Category breakdown this month
  const catMap: Record<string, number> = {};
  thisMonthExp.forEach((e) => { catMap[e.category] = (catMap[e.category] || 0) + e.amount; });

  // Last month category breakdown
  const lastCatMap: Record<string, number> = {};
  lastMonthExp.forEach((e) => { lastCatMap[e.category] = (lastCatMap[e.category] || 0) + e.amount; });

  const insights: { type: string; title: string; message: string; severity: string }[] = [];

  // Overspending detection per category
  for (const [cat, amt] of Object.entries(catMap)) {
    const lastAmt = lastCatMap[cat] || 0;
    if (lastAmt > 0) {
      const pctChange = ((amt - lastAmt) / lastAmt) * 100;
      if (pctChange > 30) {
        insights.push({
          type: 'overspending',
          title: `${cat} spending up ${pctChange.toFixed(0)}%`,
          message: `You spent ₹${amt.toLocaleString('en-IN')} on ${cat} this month — ${pctChange.toFixed(0)}% more than last month (₹${lastAmt.toLocaleString('en-IN')}).`,
          severity: pctChange > 60 ? 'critical' : 'warning',
        });
      }
    }
  }

  // Safe savings nudge
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysPassed = now.getDate();
  const projectedSpend = (thisTotal / daysPassed) * daysInMonth;
  const projectedSavings = monthlyIncome - projectedSpend;

  if (projectedSavings > 2000) {
    insights.push({
      type: 'saving_opportunity',
      title: 'Safe to invest this month',
      message: `Based on your spending pace, you can safely invest ₹${Math.floor(projectedSavings * 0.5).toLocaleString('en-IN')} this month.`,
      severity: 'positive',
    });
  }

  // End-of-month balance prediction
  insights.push({
    type: 'balance_prediction',
    title: 'Month-end balance forecast',
    message: `At current pace, you'll spend ₹${Math.round(projectedSpend).toLocaleString('en-IN')} this month, leaving ₹${Math.max(0, Math.round(monthlyIncome - projectedSpend)).toLocaleString('en-IN')} as savings.`,
    severity: projectedSavings < 0 ? 'critical' : 'info',
  });

  // Save insights to DB (deduplicate by type+day)
  const today = new Date(); today.setHours(0, 0, 0, 0);
  for (const ins of insights) {
    const exists = await AIInsight.findOne({ userId, type: ins.type, createdAt: { $gte: today } });
    if (!exists) {
      await AIInsight.create({
        userId,
        type: ins.type,
        title: ins.title,
        message: ins.message,
        severity: ins.severity,
        actionable: ins.type === 'saving_opportunity',
        actionLabel: ins.type === 'saving_opportunity' ? 'Invest Now' : undefined,
        actionRoute: ins.type === 'saving_opportunity' ? '/investments' : undefined,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });
    }
  }

  return { thisTotal, lastTotal, projectedSpend, projectedSavings, catMap, insights };
};

// ── Risk Alert Engine ────────────────────────────────────────────────────────

export const runRiskAlertEngine = async (userId: string) => {
  const user = await User.findById(userId);
  const investments = await Investment.find({ userId, isActive: true });
  const expenses = await Expense.find({ userId, date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } });

  const monthlyIncome = user?.monthlyIncome || 0;
  const monthlyExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const emiExpenses = expenses.filter((e) => e.category === 'EMIs').reduce((s, e) => s + e.amount, 0);
  const totalInvested = investments.reduce((s, i) => s + i.currentValue, 0);
  const liquidAssets = investments.filter((i) => ['fd', 'bonds'].includes(i.type)).reduce((s, i) => s + i.currentValue, 0);
  const emergencyTarget = monthlyExpenses * 6;
  const hasInsurance = investments.some((i) => i.type === 'other');

  const alerts: { alertType: string; severity: string; title: string; description: string; recommendation: string }[] = [];

  if (liquidAssets < emergencyTarget * 0.5) {
    alerts.push({ alertType: 'emergency_fund_low', severity: liquidAssets < emergencyTarget * 0.25 ? 'critical' : 'high', title: 'Emergency Fund Critical', description: `Your emergency fund (₹${liquidAssets.toLocaleString('en-IN')}) covers only ${Math.round((liquidAssets / emergencyTarget) * 100)}% of the recommended 6-month target.`, recommendation: `Build emergency fund to ₹${emergencyTarget.toLocaleString('en-IN')} by saving ₹${Math.round((emergencyTarget - liquidAssets) / 12).toLocaleString('en-IN')}/month in liquid instruments.` });
  }

  if (monthlyIncome > 0 && emiExpenses / monthlyIncome > 0.4) {
    alerts.push({ alertType: 'emi_stress', severity: 'high', title: 'High EMI Burden', description: `Your EMIs (₹${emiExpenses.toLocaleString('en-IN')}) consume ${Math.round((emiExpenses / monthlyIncome) * 100)}% of income — above the safe 40% threshold.`, recommendation: 'Consider prepaying high-interest loans or consolidating EMIs to reduce monthly burden.' });
  }

  if (!hasInsurance) {
    alerts.push({ alertType: 'insurance_gap', severity: 'medium', title: 'Insurance Gap Detected', description: 'No insurance investments detected in your portfolio.', recommendation: 'Get term life insurance (10x annual income) and health insurance (₹5-10L cover) immediately.' });
  }

  if (totalInvested === 0) {
    alerts.push({ alertType: 'no_investment', severity: 'medium', title: 'No Investments Found', description: 'You have no active investments tracked.', recommendation: 'Start a SIP of even ₹500/month in an index fund to begin wealth creation.' });
  }

  // Save new alerts (avoid duplicates within 7 days)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  for (const alert of alerts) {
    const exists = await RiskAlert.findOne({ userId, alertType: alert.alertType, createdAt: { $gte: sevenDaysAgo }, isResolved: false });
    if (!exists) {
      await RiskAlert.create({ userId, ...alert });
    }
  }

  return alerts;
};

// ── Spending Personality ─────────────────────────────────────────────────────

export const analyzeSpendingPersonality = async (userId: string) => {
  const expenses = await Expense.find({ userId, date: { $gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) } });
  const investments = await Investment.find({ userId, isActive: true });
  const user = await User.findById(userId);

  const totalSpend = expenses.reduce((s, e) => s + e.amount, 0);
  const investmentSpend = expenses.filter((e) => e.category === 'Investments').reduce((s, e) => s + e.amount, 0);
  const shoppingSpend = expenses.filter((e) => e.category === 'Shopping').reduce((s, e) => s + e.amount, 0);
  const entertainmentSpend = expenses.filter((e) => e.category === 'Entertainment').reduce((s, e) => s + e.amount, 0);
  const monthlyIncome = (user?.monthlyIncome || 1) * 3;

  const savingsRate = monthlyIncome > 0 ? (monthlyIncome - totalSpend) / monthlyIncome : 0;
  const investmentRate = totalSpend > 0 ? investmentSpend / totalSpend : 0;
  const impulseRate = totalSpend > 0 ? (shoppingSpend + entertainmentSpend) / totalSpend : 0;
  const totalInvested = investments.reduce((s, i) => s + i.currentValue, 0);

  const scores = {
    saver: Math.min(100, Math.round(savingsRate * 150)),
    impulse: Math.min(100, Math.round(impulseRate * 200)),
    lifestyle: Math.min(100, Math.round((entertainmentSpend / (totalSpend || 1)) * 300)),
    investor: Math.min(100, Math.round(investmentRate * 200 + (totalInvested > 0 ? 20 : 0))),
    riskTaker: Math.min(100, Math.round(impulseRate * 100 + (investments.some((i) => i.type === 'crypto') ? 30 : 0))),
  };

  const maxScore = Math.max(...Object.values(scores));
  const personality = maxScore === scores.saver ? 'saver' : maxScore === scores.impulse ? 'impulse_buyer' : maxScore === scores.lifestyle ? 'lifestyle_spender' : maxScore === scores.investor ? 'investor_mindset' : 'risk_taker';

  let insights: string[] = [];
  let roadmap: string[] = [];

  if (hasAI()) {
    const prompt = `Analyze this Indian user's spending personality: ${personality}
Scores: ${JSON.stringify(scores)}
Monthly income: ₹${user?.monthlyIncome?.toLocaleString('en-IN')}
Savings rate: ${(savingsRate * 100).toFixed(1)}%
Investment rate: ${(investmentRate * 100).toFixed(1)}%

Give 3 behaviour insights and 4 improvement roadmap steps. Be specific to Indian context.
Return JSON: {"insights": [...], "roadmap": [...]}`;

    try {
      const res = await openai.chat.completions.create({ model: AI_MODEL, messages: [{ role: 'user', content: prompt }], response_format: { type: 'json_object' }, max_tokens: 500 });
      const parsed = JSON.parse(res.choices[0].message.content || '{}');
      insights = parsed.insights || [];
      roadmap = parsed.roadmap || [];
    } catch { /* fallback below */ }
  }

  if (!insights.length) {
    insights = [
      `Your dominant financial personality is: ${personality.replace('_', ' ')}`,
      `You allocate ${(investmentRate * 100).toFixed(1)}% of spending to investments`,
      `Your savings rate is ${(savingsRate * 100).toFixed(1)}% — ${savingsRate > 0.2 ? 'above' : 'below'} the recommended 20%`,
    ];
    roadmap = ['Track daily expenses for 30 days', 'Set a monthly budget per category', 'Automate SIP investments', 'Review and reduce impulse purchases'];
  }

  return { personality, scores, insights, roadmap };
};

// ── Auto Savings Calculator ──────────────────────────────────────────────────

export const calculateAutoSavings = async (userId: string) => {
  const user = await User.findById(userId);
  const expenses = await Expense.find({ userId, date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } });

  const monthlyIncome = user?.monthlyIncome || 0;
  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
  const safeSavings = Math.max(0, monthlyIncome - totalSpent);
  const weeklySafe = Math.round(safeSavings / 4);

  // Round-off savings simulation
  const roundoffSavings = expenses.reduce((s, e) => {
    const roundedUp = Math.ceil(e.amount / 100) * 100;
    return s + (roundedUp - e.amount);
  }, 0);

  const suggestions = [
    { type: 'weekly', label: 'Safe Weekly Savings', amount: weeklySafe, description: `Transfer ₹${weeklySafe.toLocaleString('en-IN')} every week to savings` },
    { type: 'roundoff', label: 'Round-off Savings', amount: Math.round(roundoffSavings), description: `Save ₹${Math.round(roundoffSavings).toLocaleString('en-IN')}/month by rounding up transactions` },
    { type: 'percentage', label: '10% Rule', amount: Math.round(monthlyIncome * 0.1), description: `Auto-save 10% of income = ₹${Math.round(monthlyIncome * 0.1).toLocaleString('en-IN')}/month` },
    { type: 'micro', label: 'Micro-invest Daily', amount: Math.round(safeSavings / 30), description: `Invest ₹${Math.round(safeSavings / 30).toLocaleString('en-IN')} daily in liquid funds` },
  ];

  return { safeSavings, weeklySafe, roundoffSavings: Math.round(roundoffSavings), suggestions };
};

// ── Gamification Engine ──────────────────────────────────────────────────────

export const updateStreak = async (userId: string) => {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayExpenses = await Expense.find({ userId, date: { $gte: today } });
  const investments = await Investment.find({ userId, isActive: true, updatedAt: { $gte: today } });

  let streak = await FinancialStreak.findOne({ userId });
  if (!streak) {
    streak = await FinancialStreak.create({ userId, weeklyChallenge: { title: 'No-Spend Weekend', target: 2, current: 0, deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), completed: false } });
  }

  const isNoSpendDay = todayExpenses.length === 0;
  if (isNoSpendDay) {
    streak.noSpendDays += 1;
    streak.totalNoSpendDays += 1;
    streak.xpPoints += 50;
  }

  if (investments.length > 0) {
    streak.investmentStreak += 1;
    streak.xpPoints += 100;
  }

  // Level calculation: every 500 XP = 1 level
  streak.level = Math.floor(streak.xpPoints / 500) + 1;

  // Badge awards
  const badgeChecks = [
    { condition: streak.totalNoSpendDays >= 7, name: 'Week Warrior', icon: '🛡️', description: '7 no-spend days' },
    { condition: streak.totalNoSpendDays >= 30, name: 'Monk Mode', icon: '🧘', description: '30 no-spend days' },
    { condition: streak.xpPoints >= 1000, name: 'Money Master', icon: '💰', description: '1000 XP earned' },
    { condition: streak.investmentStreak >= 30, name: 'SIP Champion', icon: '📈', description: '30-day investment streak' },
    { condition: streak.level >= 5, name: 'Level 5 Investor', icon: '⭐', description: 'Reached Level 5' },
  ];

  for (const badge of badgeChecks) {
    if (badge.condition && !streak.badges.find((b) => b.name === badge.name)) {
      streak.badges.push({ name: badge.name, icon: badge.icon, earnedAt: new Date(), description: badge.description });
      streak.xpPoints += 200;
    }
  }

  streak.lastActivityDate = new Date();
  await streak.save();
  return streak;
};

// ── Benchmarking ─────────────────────────────────────────────────────────────

export const getBenchmarkData = async (userId: string) => {
  const user = await User.findById(userId);
  const expenses = await Expense.find({ userId, date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } });
  const investments = await Investment.find({ userId, isActive: true });

  const monthlyIncome = user?.monthlyIncome || 0;
  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
  const savingsRate = monthlyIncome > 0 ? ((monthlyIncome - totalSpent) / monthlyIncome) * 100 : 0;
  const totalInvested = investments.reduce((s, i) => s + i.currentValue, 0);

  // Simulated peer benchmarks based on income bracket
  const incomeBracket = monthlyIncome < 50000 ? 'entry' : monthlyIncome < 100000 ? 'mid' : 'senior';
  const benchmarks: Record<string, { avgSavingsRate: number; avgInvestment: number; avgSpend: number }> = {
    entry: { avgSavingsRate: 12, avgInvestment: 50000, avgSpend: 35000 },
    mid: { avgSavingsRate: 18, avgInvestment: 200000, avgSpend: 65000 },
    senior: { avgSavingsRate: 25, avgInvestment: 800000, avgSpend: 120000 },
  };

  const peer = benchmarks[incomeBracket];
  const savingsPercentile = Math.min(99, Math.round((savingsRate / peer.avgSavingsRate) * 50 + 25));
  const investmentPercentile = Math.min(99, Math.round((totalInvested / peer.avgInvestment) * 50 + 25));

  return {
    savingsRate: Math.round(savingsRate),
    savingsPercentile,
    investmentPercentile,
    peerAvgSavingsRate: peer.avgSavingsRate,
    peerAvgInvestment: peer.avgInvestment,
    incomeBracket,
    message: `You save more than ${savingsPercentile}% of users in your income range.`,
    investmentMessage: `Your portfolio is larger than ${investmentPercentile}% of similar earners.`,
  };
};

// ── Autopilot Monthly Report ─────────────────────────────────────────────────

export const generateMonthlyReport = async (userId: string): Promise<string> => {
  const user = await User.findById(userId);
  const expenses = await Expense.find({ userId, date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } });
  const investments = await Investment.find({ userId, isActive: true });

  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
  const totalInvested = investments.reduce((s, i) => s + i.currentValue, 0);
  const catBreakdown = expenses.reduce((acc, e) => { acc[e.category] = (acc[e.category] || 0) + e.amount; return acc; }, {} as Record<string, number>);
  const topCategory = Object.entries(catBreakdown).sort((a, b) => b[1] - a[1])[0];

  if (!hasAI()) {
    return `📊 Monthly Financial Report\n\nIncome: ₹${user?.monthlyIncome?.toLocaleString('en-IN')}\nTotal Spent: ₹${totalSpent.toLocaleString('en-IN')}\nTop Category: ${topCategory?.[0]} (₹${topCategory?.[1]?.toLocaleString('en-IN')})\nPortfolio Value: ₹${totalInvested.toLocaleString('en-IN')}\n\nAdd your OpenAI API key for detailed AI analysis.`;
  }

  const prompt = `Generate a concise monthly financial report for an Indian user:
Income: ₹${user?.monthlyIncome?.toLocaleString('en-IN')}
Total Spent: ₹${totalSpent.toLocaleString('en-IN')}
Savings: ₹${((user?.monthlyIncome || 0) - totalSpent).toLocaleString('en-IN')}
Top spending: ${topCategory?.[0]} (₹${topCategory?.[1]?.toLocaleString('en-IN')})
Portfolio: ₹${totalInvested.toLocaleString('en-IN')}

Include: performance summary, 3 key actions for next month, tax saving opportunity if any. Keep it under 200 words.`;

  const res = await openai.chat.completions.create({ model: AI_MODEL, messages: [{ role: 'user', content: prompt }], max_tokens: 400 });
  return res.choices[0].message.content || 'Report generation failed.';
};

// ── Life Simulator ───────────────────────────────────────────────────────────

export const simulateLifeDecision = async (userId: string, scenario: string, inputs: Record<string, number | string>) => {
  const user = await User.findById(userId);
  const investments = await Investment.find({ userId, isActive: true });

  const currentNetWorth = investments.reduce((s, i) => s + i.currentValue, 0);
  const monthlyIncome = user?.monthlyIncome || 0;
  const monthlyExpenses = user?.monthlyExpenses || 0;
  const monthlySavings = monthlyIncome - monthlyExpenses;
  const age = user?.age || 30;
  const retirementAge = 60;
  const yearsToRetirement = retirementAge - age;
  const growthRate = 0.12;

  // Project net worth without decision
  const withoutDecision = Array.from({ length: Math.min(yearsToRetirement, 20) }, (_, i) => ({
    year: new Date().getFullYear() + i + 1,
    withoutDecision: Math.round(currentNetWorth * Math.pow(1 + growthRate, i + 1) + monthlySavings * 12 * ((Math.pow(1 + growthRate, i + 1) - 1) / growthRate)),
    withDecision: 0,
  }));

  // Scenario-specific impact
  let costImpact = 0; let incomeImpact = 0; let retirementImpact = 0;
  let warnings: string[] = []; let opportunities: string[] = [];

  switch (scenario) {
    case 'buy_house':
      costImpact = Number(inputs.downPayment || 0);
      incomeImpact = -Number(inputs.emiAmount || 0);
      retirementImpact = -2;
      warnings = ['EMI will reduce monthly investable surplus', 'Property is illiquid — keep emergency fund intact'];
      opportunities = ['Home loan interest deduction up to ₹2L under 80EE', 'Principal repayment qualifies under 80C'];
      break;
    case 'higher_studies':
      costImpact = Number(inputs.courseFee || 0);
      incomeImpact = Number(inputs.expectedSalaryHike || 0) / 12;
      retirementImpact = -Number(inputs.studyYears || 2);
      warnings = ['Career gap reduces compounding years', 'Education loan interest adds to debt burden'];
      opportunities = ['Higher qualification can 2-3x income in 5 years', 'Education loan interest deductible under 80E'];
      break;
    case 'career_break':
      incomeImpact = -monthlyIncome;
      retirementImpact = -Number(inputs.breakMonths || 6) / 12;
      warnings = ['Zero income period depletes emergency fund', 'SIP continuity critical during break'];
      opportunities = ['Use break for upskilling', 'Pause non-essential SIPs, keep PPF/NPS active'];
      break;
    case 'startup':
      costImpact = Number(inputs.investment || 0);
      incomeImpact = -monthlyIncome * 0.5;
      retirementImpact = Number(inputs.successProbability || 30) > 50 ? 5 : -3;
      warnings = ['High risk — 90% startups fail in 5 years', 'Keep 12-month runway before quitting job'];
      opportunities = ['Potential 10-100x returns if successful', 'Startup losses can offset other income for tax'];
      break;
    case 'marriage':
      incomeImpact = Number(inputs.partnerIncome || 0) / 12 - Number(inputs.additionalExpenses || 0);
      costImpact = Number(inputs.weddingCost || 0);
      retirementImpact = 1;
      warnings = ['Wedding cost can set back savings by 1-2 years', 'Joint liabilities need clear financial planning'];
      opportunities = ['Dual income accelerates wealth building', 'HRA optimization possible with joint planning'];
      break;
    case 'move_abroad':
      incomeImpact = Number(inputs.foreignSalary || 0) / 12 - monthlyIncome;
      retirementImpact = 2;
      warnings = ['NRI status changes tax obligations', 'Indian investments need NRE/NRO account restructuring'];
      opportunities = ['Foreign income can significantly boost savings', 'Remittances can fund Indian real estate'];
      break;
    default:
      break;
  }

  const adjustedSavings = monthlySavings + incomeImpact;
  const projection = withoutDecision.map((d, i) => ({
    ...d,
    withDecision: Math.round(
      Math.max(0, currentNetWorth - costImpact) * Math.pow(1 + growthRate, i + 1) +
      Math.max(0, adjustedSavings) * 12 * ((Math.pow(1 + growthRate, i + 1) - 1) / growthRate)
    ),
  }));

  const riskScore = Math.min(100, Math.round((costImpact / (currentNetWorth || 1)) * 50 + Math.abs(incomeImpact / (monthlyIncome || 1)) * 50));

  let summary = '';
  if (hasAI()) {
    try {
      const res = await openai.chat.completions.create({
        model: AI_MODEL,
        messages: [{ role: 'user', content: `Summarize this life decision impact for an Indian user in 2 sentences: Scenario: ${scenario}, Cost: ₹${costImpact.toLocaleString('en-IN')}, Monthly income change: ₹${incomeImpact.toLocaleString('en-IN')}, Retirement impact: ${retirementImpact} years, Risk score: ${riskScore}/100` }],
        max_tokens: 150,
      });
      summary = res.choices[0].message.content || '';
    } catch { /* fallback */ }
  }

  if (!summary) summary = `This decision has a risk score of ${riskScore}/100. ${retirementImpact < 0 ? `It may delay your retirement by ${Math.abs(retirementImpact)} years.` : `It could accelerate your retirement by ${retirementImpact} years.`}`;

  return { netWorthProjection: projection, retirementImpact, riskScore, summary, warnings, opportunities };
};
