import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import User from '../models/User';

const hasAI = () => process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key';

const LIFE_EVENT_ADVICE: Record<string, string> = {
  salary_hike: `💰 Salary Hike Action Plan:\n1. Invest 50% of hike amount in SIP immediately\n2. Increase PPF contribution to max ₹1.5L/year\n3. Review 80C — top up ELSS if under ₹1.5L\n4. Increase term insurance cover proportionally\n5. Build emergency fund to 6 months of new salary\n6. Avoid lifestyle inflation — keep expenses same`,
  bonus: `🎉 Bonus Received Action Plan:\n1. Pay off any high-interest debt first (credit card, personal loan)\n2. Top up emergency fund if below 6 months expenses\n3. Invest 40% in lump sum ELSS or index fund\n4. Prepay home loan principal if rate > 8.5%\n5. Max out NPS for extra ₹50,000 deduction under 80CCD(1B)\n6. Keep 10% for planned expenses`,
  marriage: `💍 Marriage Financial Plan:\n1. Open joint savings account for shared expenses\n2. Review and update insurance nominees\n3. The higher earner should claim HRA exemption\n4. Both invest in NPS for double 80CCD(1B) benefit = ₹1L deduction\n5. Create joint emergency fund = 6 months combined expenses\n6. Plan joint SIP for long-term goals`,
  child_birth: `👶 Child Birth Financial Plan:\n1. Start Sukanya Samriddhi (girl) or PPF immediately\n2. Get child insurance rider on your term plan\n3. Increase health insurance cover to family floater\n4. Start SIP of ₹5,000/month for education corpus\n5. Create a will and update nominees\n6. Education corpus needed: ₹50L+ in 18 years`,
  job_loss: `😟 Job Loss Action Plan:\n1. Pause all non-essential SIPs immediately\n2. Keep PPF and NPS active — don't withdraw\n3. Activate emergency fund — target 6 months runway\n4. File for PF withdrawal if needed (after 2 months)\n5. Maintain health insurance via COBRA or new policy\n6. Do NOT redeem equity investments — market will recover`,
  inheritance: `🏦 Inheritance Action Plan:\n1. Don't rush — keep in FD for 3 months while planning\n2. Pay off all high-interest debt first\n3. Allocate: 50% equity MF, 30% debt, 10% gold, 10% liquid\n4. Consult CA for tax implications (inheritance tax rules)\n5. Update your will and estate plan\n6. Consider real estate only if corpus > ₹50L`,
  home_purchase: `🏠 Home Purchase Plan:\n1. Keep EMI below 30% of monthly income\n2. Claim home loan interest under Section 24 (up to ₹2L)\n3. Claim principal repayment under 80C (up to ₹1.5L)\n4. Maintain emergency fund separately — don't use for down payment\n5. Get term insurance = outstanding loan amount\n6. Continue SIPs — don't stop for EMI`,
};

const COUPLE_PLAN_TEMPLATE = (
  myIncome: number, myAge: number, myRisk: string,
  combinedIncome: number, combinedExpenses: number, combinedSavings: number
) => `💑 Joint Financial Plan

Combined Income: ₹${combinedIncome.toLocaleString('en-IN')}/month
Combined Expenses: ₹${combinedExpenses.toLocaleString('en-IN')}/month
Combined Savings: ₹${combinedSavings.toLocaleString('en-IN')}/month
Savings Rate: ${combinedIncome > 0 ? Math.round((combinedSavings / combinedIncome) * 100) : 0}%

1. HRA Optimisation
   The higher-earning partner should claim HRA to maximise exemption.
   Rent receipts must be in that partner's name.

2. NPS Strategy
   Both partners invest ₹50,000/year in NPS each.
   Combined extra deduction: ₹1,00,000 under 80CCD(1B).
   Tax saved: ₹31,200 (at 30% bracket).

3. Joint SIP Allocation
   Total monthly SIP: ₹${Math.round(combinedSavings * 0.6).toLocaleString('en-IN')}
   • 60% Equity index funds (Nifty 50 + Nifty Next 50)
   • 30% Debt funds (short duration)
   • 10% Gold ETF

4. Tax Regime
   Each partner independently chooses Old or New regime.
   Partner with more deductions → Old Regime.
   Partner with fewer deductions → New Regime.

5. Insurance
   • Term insurance: 10x annual income each
   • Family floater health: ₹10L minimum
   • Critical illness rider recommended

6. Emergency Fund
   Target: ₹${(combinedExpenses * 6).toLocaleString('en-IN')} (6 months combined expenses)
   Keep in: Liquid mutual fund or high-yield savings account`;

export const getLifeEventAdvice = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { event, details } = req.body;
    if (!event) { res.status(400).json({ success: false, message: 'event is required' }); return; }

    const user = await User.findById(req.user!._id).select('age monthlyIncome riskProfile').lean();
    const u = user as any;

    // Try AI first, fall back to deterministic advice
    let advice = LIFE_EVENT_ADVICE[event] || `Financial advice for ${event}:\n1. Review your emergency fund\n2. Update insurance coverage\n3. Consult a financial advisor\n4. Continue SIP investments\n5. Update your will and nominees`;

    if (hasAI()) {
      try {
        const { openai, AI_MODEL } = await import('../config/ai');
        const prompt = `As an Indian financial advisor, give specific advice for: ${event}
Details: ${JSON.stringify(details || {})}
User: Age ${u?.age}, Income ₹${u?.monthlyIncome}/month, Risk: ${u?.riskProfile}
Give 6 numbered action points with specific Indian instruments (SIP, ELSS, NPS, PPF, term insurance). Be concise.`;
        const response = await openai.chat.completions.create({ model: AI_MODEL, messages: [{ role: 'user', content: prompt }], max_tokens: 600 });
        advice = response.choices[0].message.content || advice;
      } catch { /* use deterministic fallback */ }
    }

    res.json({ success: true, advice, event });
  } catch (err) {
    console.error('[ADVISOR] Life event error:', err instanceof Error ? err.message : err);
    res.json({ success: true, advice: 'Review your emergency fund, insurance, and continue SIP investments.', event: req.body?.event });
  }
};

export const getCoupleFinancialPlan = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user!._id).select('monthlyIncome monthlyExpenses age riskProfile partnerId').lean();
    const u = user as any;

    const partner = u?.partnerId ? await User.findById(u.partnerId).select('monthlyIncome monthlyExpenses age riskProfile').lean() : null;
    const p = partner as any;

    const combinedIncome = (u?.monthlyIncome || 0) + (p?.monthlyIncome || 0);
    const combinedExpenses = (u?.monthlyExpenses || 0) + (p?.monthlyExpenses || 0);
    const combinedSavings = combinedIncome - combinedExpenses;

    let plan = COUPLE_PLAN_TEMPLATE(u?.monthlyIncome || 0, u?.age || 30, u?.riskProfile || 'moderate', combinedIncome, combinedExpenses, combinedSavings);

    if (hasAI()) {
      try {
        const { openai, AI_MODEL } = await import('../config/ai');
        const prompt = `Create a joint financial plan for an Indian couple:
Person 1: Age ${u?.age}, Income ₹${u?.monthlyIncome}/month, Risk: ${u?.riskProfile}
Person 2: Age ${p?.age || 'N/A'}, Income ₹${p?.monthlyIncome || 0}/month
Combined Income: ₹${combinedIncome}/month, Savings: ₹${combinedSavings}/month
Cover: HRA optimisation, NPS strategy, joint SIP, tax regime choice, insurance, emergency fund. Be concise.`;
        const response = await openai.chat.completions.create({ model: AI_MODEL, messages: [{ role: 'user', content: prompt }], max_tokens: 700 });
        plan = response.choices[0].message.content || plan;
      } catch { /* use deterministic fallback */ }
    }

    res.json({ success: true, plan, summary: { combinedIncome, combinedExpenses, combinedSavings } });
  } catch (err) {
    console.error('[ADVISOR] Couple plan error:', err instanceof Error ? err.message : err);
    res.json({ success: true, plan: 'Update your profile with income details to generate a joint financial plan.', summary: { combinedIncome: 0, combinedExpenses: 0, combinedSavings: 0 } });
  }
};

export const invitePartner = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { partnerEmail } = req.body;
    if (!partnerEmail) { res.status(400).json({ success: false, message: 'partnerEmail is required' }); return; }
    const partner = await User.findOne({ email: String(partnerEmail).toLowerCase() });
    if (!partner) { res.status(404).json({ success: false, message: 'No account found with that email' }); return; }
    await Promise.all([
      User.findByIdAndUpdate(req.user!._id, { partnerId: partner._id }),
      User.findByIdAndUpdate(partner._id, { partnerId: req.user!._id }),
    ]);
    res.json({ success: true, message: 'Partner linked successfully' });
  } catch (err) {
    console.error('[ADVISOR] Invite partner error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Failed to link partner' });
  }
};
