'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, Plus, Zap } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/authStore';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  expenseLogged?: boolean;
}

interface UserData {
  name?: string;
  monthlyIncome?: number;
  monthlyExpenses?: number;
  age?: number;
  riskProfile?: string;
}

// ─── Deterministic Finance Bot ───────────────────────────────────────────────

function sipFV(monthly: number, years: number, annualRate: number): number {
  const r = annualRate / 12 / 100;
  const n = years * 12;
  return monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
}

function calcTax(income: number, regime: 'old' | 'new'): number {
  if (regime === 'new') {
    if (income <= 300000) return 0;
    if (income <= 700000) return (income - 300000) * 0.05;
    if (income <= 1000000) return 20000 + (income - 700000) * 0.10;
    if (income <= 1200000) return 50000 + (income - 1000000) * 0.15;
    if (income <= 1500000) return 80000 + (income - 1200000) * 0.20;
    return 140000 + (income - 1500000) * 0.30;
  }
  if (income <= 250000) return 0;
  if (income <= 500000) return (income - 250000) * 0.05;
  if (income <= 1000000) return 12500 + (income - 500000) * 0.20;
  return 112500 + (income - 1000000) * 0.30;
}

function extractAmount(msg: string): number | null {
  const m = msg.match(/(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  if (!m) return null;
  return parseFloat(m[1].replace(/,/g, ''));
}

function detectExpense(msg: string): { amount: number; category: string; description: string } | null {
  const amount = extractAmount(msg);
  if (!amount) return null;
  const lower = msg.toLowerCase();
  const category =
    /lunch|dinner|breakfast|food|zomato|swiggy|restaurant|cafe|chai|coffee/.test(lower) ? 'Food' :
    /uber|ola|petrol|fuel|metro|bus|train|cab|auto|rapido/.test(lower) ? 'Travel' :
    /rent|pg|hostel/.test(lower) ? 'Rent' :
    /electricity|water|gas|internet|mobile|recharge|bill/.test(lower) ? 'Bills' :
    /amazon|flipkart|shopping|mall|clothes|myntra/.test(lower) ? 'Shopping' :
    /sip|mutual|invest|elss|ppf|nps/.test(lower) ? 'Investments' :
    /emi|loan/.test(lower) ? 'EMIs' :
    /insurance|lic|premium/.test(lower) ? 'Insurance' :
    /doctor|hospital|medicine|pharmacy/.test(lower) ? 'Healthcare' :
    /movie|netflix|spotify|game|entertainment/.test(lower) ? 'Entertainment' : null;
  if (!category) return null;
  const description = msg.replace(/(?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d{1,2})?/gi, '').replace(/\b(spent|paid|bought|for|on)\b/gi, '').trim().substring(0, 50) || category;
  return { amount, category, description };
}

function getBotReply(message: string, user: UserData): { reply: string; expenseLogged?: { amount: number; category: string; description: string } } {
  const msg = message.toLowerCase().trim();
  const income = user.monthlyIncome || 0;
  const expenses = user.monthlyExpenses || 0;
  const savings = income - expenses;
  const name = user.name?.split(' ')[0] || 'there';

  // ── Expense logging ──────────────────────────────────────────────────────
  const expenseData = detectExpense(msg);
  if (expenseData && (msg.includes('spent') || msg.includes('paid') || msg.includes('bought') || /^(food|lunch|dinner|travel|uber|zomato|rent|bill|emi|insurance)/.test(msg))) {
    return {
      reply: `✅ Logged ₹${expenseData.amount.toLocaleString('en-IN')} for ${expenseData.description} under **${expenseData.category}**.\n\nTip: ${expenseData.category === 'Food' ? 'Cooking at home can save ₹3,000–5,000/month.' : expenseData.category === 'Travel' ? 'Consider monthly passes for regular commutes.' : 'Track this category to spot patterns.'}`,
      expenseLogged: expenseData,
    };
  }

  // ── SIP / Investment ─────────────────────────────────────────────────────
  if (/sip|mutual fund|invest|elss|index fund|nifty/.test(msg)) {
    const amountMatch = extractAmount(msg);
    const monthly = amountMatch || (savings > 0 ? Math.round(savings * 0.3) : 5000);
    const years = msg.includes('10') ? 10 : msg.includes('15') ? 15 : msg.includes('20') ? 20 : 10;
    const rate = user.riskProfile === 'aggressive' ? 14 : user.riskProfile === 'conservative' ? 10 : 12;
    const fv = sipFV(monthly, years, rate);
    return {
      reply: `📈 **SIP Calculator**\n\nMonthly SIP: ₹${monthly.toLocaleString('en-IN')}\nDuration: ${years} years\nExpected return: ${rate}% p.a.\n\n💰 Estimated corpus: **₹${Math.round(fv).toLocaleString('en-IN')}**\n\n**Recommended funds:**\n• Nifty 50 Index Fund (low cost, diversified)\n• Parag Parikh Flexi Cap (international exposure)\n• HDFC Mid Cap Opportunities (higher growth)\n\nStart with ₹500/month if budget is tight — consistency beats amount.`,
    };
  }

  // ── Tax / 80C ────────────────────────────────────────────────────────────
  if (/80c|80d|tax|deduction|elss|ppf|nps|hra|form 16|itr|income tax/.test(msg)) {
    if (income > 0) {
      const annualIncome = income * 12;
      const taxableOld = Math.max(0, annualIncome - 150000 - 50000);
      const taxableNew = Math.max(0, annualIncome - 75000);
      const taxOld = Math.round(calcTax(taxableOld, 'old') * 1.04);
      const taxNew = Math.round(calcTax(taxableNew, 'new') * 1.04);
      const better = taxOld <= taxNew ? 'Old Regime' : 'New Regime';
      const saving = Math.abs(taxOld - taxNew);
      return {
        reply: `📋 **Tax Analysis for ${name}**\n\nAnnual Income: ₹${annualIncome.toLocaleString('en-IN')}\n\nOld Regime Tax: ₹${taxOld.toLocaleString('en-IN')}\nNew Regime Tax: ₹${taxNew.toLocaleString('en-IN')}\n\n✅ **${better} saves you ₹${saving.toLocaleString('en-IN')}**\n\n**80C Investments (save up to ₹46,800 tax):**\n• ELSS Mutual Funds — best returns + tax saving\n• PPF — safe, 7.1% tax-free\n• NPS — extra ₹50,000 under 80CCD(1B)\n• Life Insurance premium\n\n**80D:** Health insurance up to ₹25,000 deduction`,
      };
    }
    return {
      reply: `📋 **Tax Saving Guide**\n\n**Section 80C** — Save up to ₹1.5 Lakh:\n• ELSS Mutual Funds (3yr lock-in, best returns)\n• PPF (15yr, 7.1% tax-free)\n• NPS (extra ₹50K under 80CCD(1B))\n• Life Insurance premium\n• Home loan principal\n\n**Section 80D** — Health Insurance:\n• Self + family: ₹25,000\n• Parents (senior): ₹50,000\n\n**HRA Exemption** — If you pay rent, claim HRA\n\nMax tax saving possible: ₹75,000+ per year`,
    };
  }

  // ── FIRE / Retirement ────────────────────────────────────────────────────
  if (/fire|retire|retirement|financial independence|corpus/.test(msg)) {
    if (income > 0) {
      const annualExpenses = expenses * 12;
      const fireNumber = annualExpenses * 25;
      const currentSavings = savings;
      const yearsToFire = income > 0 ? Math.round(Math.log(fireNumber / (currentSavings * 12 || 1)) / Math.log(1.12)) : 30;
      return {
        reply: `🔥 **Your FIRE Number**\n\nMonthly Expenses: ₹${expenses.toLocaleString('en-IN')}\nAnnual Expenses: ₹${annualExpenses.toLocaleString('en-IN')}\n\n**FIRE Corpus Needed: ₹${fireNumber.toLocaleString('en-IN')}**\n(25x annual expenses — 4% withdrawal rule)\n\nMonthly Savings: ₹${currentSavings.toLocaleString('en-IN')}\nEstimated years to FIRE: ~${Math.max(5, yearsToFire)} years\n\n**Accelerate FIRE:**\n• Increase savings rate to 40%+\n• Invest in equity-heavy portfolio\n• Reduce lifestyle inflation\n• Build multiple income streams`,
      };
    }
    return {
      reply: `🔥 **FIRE Planning Basics**\n\nFIRE Number = Annual Expenses × 25\n\nExample: ₹50,000/month expenses → FIRE corpus = **₹1.5 Crore**\n\n**Steps to FIRE:**\n1. Track every expense\n2. Save 30–50% of income\n3. Invest in index funds via SIP\n4. Avoid lifestyle inflation\n5. Build emergency fund (6 months)\n\nUpdate your profile with income/expenses for a personalized FIRE number.`,
    };
  }

  // ── Emergency Fund ───────────────────────────────────────────────────────
  if (/emergency|emergency fund|liquid|safety/.test(msg)) {
    const target = expenses * 6;
    return {
      reply: `🏦 **Emergency Fund**\n\nTarget: 6 months of expenses\n${expenses > 0 ? `Your target: **₹${target.toLocaleString('en-IN')}**\n\n` : ''}**Where to keep it:**\n• High-yield savings account (4–6% interest)\n• Liquid mutual funds (better returns, instant withdrawal)\n• FD with sweep-in facility\n\n**Do NOT invest emergency fund in:**\n• Stocks or equity funds\n• Crypto or volatile assets\n\nBuild it before starting SIPs.`,
    };
  }

  // ── Budget / Spending ────────────────────────────────────────────────────
  if (/budget|spend|spending|expense|saving|save money/.test(msg)) {
    if (income > 0) {
      const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;
      const status = savingsRate >= 30 ? '🟢 Excellent' : savingsRate >= 20 ? '🟡 Good' : savingsRate >= 10 ? '🟠 Fair' : '🔴 Needs improvement';
      return {
        reply: `💸 **Budget Analysis for ${name}**\n\nMonthly Income: ₹${income.toLocaleString('en-IN')}\nMonthly Expenses: ₹${expenses.toLocaleString('en-IN')}\nMonthly Savings: ₹${savings.toLocaleString('en-IN')}\nSavings Rate: ${savingsRate}% — ${status}\n\n**50-30-20 Rule:**\n• 50% Needs: ₹${Math.round(income * 0.5).toLocaleString('en-IN')}\n• 30% Wants: ₹${Math.round(income * 0.3).toLocaleString('en-IN')}\n• 20% Savings: ₹${Math.round(income * 0.2).toLocaleString('en-IN')}\n\n${savingsRate < 20 ? '⚡ Tip: Cut discretionary spending by 10% to boost savings.' : '✅ Great savings rate! Consider increasing SIP.'}`,
      };
    }
    return {
      reply: `💸 **Smart Budgeting Tips**\n\n**50-30-20 Rule:**\n• 50% — Needs (rent, food, bills)\n• 30% — Wants (entertainment, dining)\n• 20% — Savings & investments\n\n**Quick wins to save more:**\n• Cancel unused subscriptions\n• Cook at home 4 days/week\n• Use UPI cashback offers\n• Buy groceries in bulk\n• Avoid EMI for depreciating items\n\nUpdate your profile with income to get personalized analysis.`,
    };
  }

  // ── Insurance ────────────────────────────────────────────────────────────
  if (/insurance|term|health|life insurance|cover/.test(msg)) {
    return {
      reply: `🛡️ **Insurance Guide**\n\n**Term Life Insurance (Must-have):**\n• Cover = 10–15x annual income\n• Buy before age 35 for lowest premium\n• ₹1 Crore cover ≈ ₹8,000–12,000/year\n• Recommended: LIC Tech Term, HDFC Click2Protect\n\n**Health Insurance (Must-have):**\n• Minimum ₹5 Lakh cover\n• Family floater for dependents\n• ₹10L cover ≈ ₹15,000–25,000/year\n• Recommended: Niva Bupa, Star Health\n\n**Avoid:**\n• ULIPs (mix of insurance + investment)\n• Endowment plans (low returns)\n• Insurance as investment`,
    };
  }

  // ── PPF / NPS / FD ───────────────────────────────────────────────────────
  if (/ppf|public provident/.test(msg)) {
    return { reply: `🏦 **PPF (Public Provident Fund)**\n\n• Interest: 7.1% p.a. (tax-free)\n• Lock-in: 15 years (extendable)\n• Max investment: ₹1.5L/year\n• 80C deduction eligible\n• Partial withdrawal after 7 years\n\n₹1.5L/year for 15 years → **₹40+ Lakhs** (tax-free)\n\nBest for: Conservative investors, tax saving, long-term wealth` };
  }

  if (/nps|national pension/.test(msg)) {
    return { reply: `🎯 **NPS (National Pension System)**\n\n• Extra ₹50,000 deduction under 80CCD(1B)\n• Market-linked returns (10–12% historically)\n• 60% lump sum at retirement (tax-free)\n• 40% must buy annuity\n\n**Tax benefit:** If in 30% bracket, ₹50K NPS saves ₹15,600 tax\n\nBest for: Additional tax saving beyond 80C limit` };
  }

  if (/fd|fixed deposit/.test(msg)) {
    const fdAmount = extractAmount(msg) || 100000;
    const fdReturn = fdAmount * Math.pow(1.07, 1) - fdAmount;
    return { reply: `🏦 **Fixed Deposit**\n\nAmount: ₹${fdAmount.toLocaleString('en-IN')}\nRate: ~7% p.a.\n1-year interest: ₹${Math.round(fdReturn).toLocaleString('en-IN')}\n\n**Better alternatives:**\n• Liquid funds: 6.5–7.5% (more tax-efficient)\n• Debt mutual funds: 7–8% (indexation benefit)\n• RBI Floating Rate Bonds: 8.05%\n\nFD interest is fully taxable. Consider debt funds for better post-tax returns.` };
  }

  // ── Net worth ────────────────────────────────────────────────────────────
  if (/net worth|wealth|portfolio|assets/.test(msg)) {
    return {
      reply: `📊 **Building Net Worth**\n\n**Net Worth = Assets − Liabilities**\n\n**Assets to build:**\n• Equity mutual funds (long-term growth)\n• PPF / NPS (tax-efficient)\n• Real estate (after emergency fund)\n• Gold (5–10% of portfolio)\n\n**Liabilities to reduce:**\n• Pay off high-interest debt first\n• Avoid personal loans for consumption\n• Prepay home loan if rate > 8.5%\n\n**Wealth building formula:**\nIncome − Expenses = Savings → Invest → Compound → Wealth\n\nCheck your Investments tab for current portfolio value.`,
    };
  }

  // ── Greeting ─────────────────────────────────────────────────────────────
  if (/^(hi|hello|hey|namaste|good morning|good evening|hii|helo)/.test(msg)) {
    return {
      reply: `👋 Hello ${name}! I'm your Finance Mentor.\n\nI can help you with:\n• 📈 SIP & investment planning\n• 📋 Tax saving (80C, 80D, NPS)\n• 🔥 FIRE retirement planning\n• 💸 Budget & expense tracking\n• 🛡️ Insurance guidance\n• 🏦 PPF, NPS, FD advice\n\nJust ask me anything or type what you spent (e.g. "Spent ₹500 on lunch")`,
    };
  }

  // ── How much spent ───────────────────────────────────────────────────────
  if (/how much.*spend|how much.*spent|monthly.*expense/.test(msg)) {
    if (expenses > 0) {
      return { reply: `💸 Your monthly expenses are set to **₹${expenses.toLocaleString('en-IN')}**.\n\nGo to the **Expenses** tab to see a detailed breakdown by category and daily trend.\n\nYour savings rate: ${income > 0 ? Math.round((savings / income) * 100) : 0}%` };
    }
    return { reply: `Go to the **Expenses** tab to see your spending breakdown. You can also tell me what you spent and I'll log it — e.g. "Spent ₹300 on groceries"` };
  }

  // ── Default ───────────────────────────────────────────────────────────────
  const topics = [
    '📈 **SIP planning** — "Suggest SIP for ₹5,000/month"',
    '📋 **Tax saving** — "How to save tax under 80C?"',
    '🔥 **FIRE number** — "What is my retirement corpus?"',
    '💸 **Budget** — "Analyze my spending"',
    '🛡️ **Insurance** — "How much term insurance do I need?"',
    '🏦 **PPF/NPS** — "Should I invest in PPF or NPS?"',
    '💰 **Expense log** — "Spent ₹500 on lunch"',
  ];
  return {
    reply: `I can help you with:\n\n${topics.join('\n')}\n\nWhat would you like to know, ${name}?`,
  };
}

// ─── Component ────────────────────────────────────────────────────────────────

const QUICK_PROMPTS = [
  'Suggest SIP for ₹10,000/month',
  'How to save tax under 80C?',
  'What is my FIRE number?',
  'Spent ₹500 on lunch',
  'How much term insurance do I need?',
  'Should I invest in PPF or NPS?',
];

export default function ChatPage() {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `Hi ${user?.name?.split(' ')[0] || 'there'}! 👋 I'm your Finance Mentor.\n\nI can help you with SIP planning, tax saving, FIRE planning, budgeting, insurance, and more.\n\nYou can also log expenses by typing: "Spent ₹500 on lunch"\n\nWhat would you like to know?`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  const sendMessage = useCallback((text?: string) => {
    const messageText = (text || input).trim();
    if (!messageText || loading) return;

    const userMsg: Message = { role: 'user', content: messageText, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    // Simulate brief typing delay for natural feel
    setTimeout(() => {
      const { reply, expenseLogged } = getBotReply(messageText, {
        name: user?.name,
        monthlyIncome: user?.monthlyIncome,
        monthlyExpenses: user?.monthlyExpenses,
        age: user?.age,
        riskProfile: user?.riskProfile,
      });

      setMessages((prev) => [...prev, {
        role: 'assistant',
        content: reply,
        timestamp: new Date(),
        expenseLogged: !!expenseLogged,
      }]);
      setLoading(false);
    }, 400);
  }, [input, loading, user]);

  const formatMessage = (content: string) =>
    content.split('\n').map((line, i, arr) => (
      <span key={i}>
        {line.startsWith('**') && line.endsWith('**')
          ? <strong>{line.slice(2, -2)}</strong>
          : line.replace(/\*\*(.*?)\*\*/g, '$1').split(/\*\*(.*?)\*\*/).map((part, j) =>
              j % 2 === 1 ? <strong key={j}>{part}</strong> : part
            )
        }
        {i < arr.length - 1 && <br />}
      </span>
    ));

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bot className="w-6 h-6 text-violet-400" /> Finance Mentor
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Always-on financial advisor — no internet required</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setMessages([{ role: 'assistant', content: `Hi again! What can I help you with?`, timestamp: new Date() }])}>
          <Plus className="w-4 h-4 mr-2" /> New Chat
        </Button>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${msg.role === 'assistant' ? 'bg-gradient-to-br from-violet-500 to-cyan-500' : 'bg-accent'}`}>
                  {msg.role === 'assistant' ? <Bot className="w-4 h-4 text-white" /> : <User className="w-4 h-4" />}
                </div>
                <div className={`max-w-[78%] flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${msg.role === 'assistant' ? 'bg-accent/60 rounded-tl-sm' : 'bg-violet-600 text-white rounded-tr-sm'}`}>
                    {formatMessage(msg.content)}
                  </div>
                  {msg.expenseLogged && (
                    <div className="flex items-center gap-1 text-xs text-green-400">
                      <Zap className="w-3 h-3" /> Expense logged
                    </div>
                  )}
                  <span className="text-xs text-muted-foreground px-1">
                    {msg.timestamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-accent/60">
                <div className="flex gap-1 items-center">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts */}
        <div className="px-4 py-2 border-t border-border">
          <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {QUICK_PROMPTS.map((prompt, i) => (
              <button
                key={i}
                onClick={() => sendMessage(prompt)}
                className="flex-shrink-0 px-3 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs hover:bg-violet-500/20 transition-colors whitespace-nowrap"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Input */}
        <div className="p-4 border-t border-border">
          <div className="flex gap-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder="Ask about SIP, tax, FIRE... or type 'Spent ₹500 on lunch'"
              className="flex-1 px-4 py-3 rounded-xl bg-accent/50 border border-border text-sm focus:outline-none focus:border-violet-500 transition-colors"
            />
            <Button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              className="bg-gradient-to-r from-violet-600 to-cyan-600 border-0 px-4"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
