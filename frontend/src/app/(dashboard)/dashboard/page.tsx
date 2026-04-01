'use client';
import { useEffect, useState, memo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Wallet, Shield, Zap, ArrowUpRight, ArrowDownRight, Target } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { cachedGet } from '@/lib/api';
import { formatNumber, formatCurrency, getScoreColor } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

// Skeleton component — memoized, never re-renders
const KPISkeleton = memo(() => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
    {[...Array(4)].map((_, i) => (
      <div key={i} className="h-32 rounded-2xl bg-card border border-border animate-pulse" />
    ))}
  </div>
));
KPISkeleton.displayName = 'KPISkeleton';

const ChartSkeleton = memo(() => (
  <div className="h-[200px] rounded-xl bg-accent/30 animate-pulse" />
));
ChartSkeleton.displayName = 'ChartSkeleton';

// Memoized KPI card — only re-renders when its own props change
const KPICard = memo(({ title, value, change, positive, icon: Icon, color }: {
  title: string; value: string; change: string; positive: boolean;
  icon: React.ElementType; color: string;
}) => (
  <Card className="card-hover">
    <CardContent className="p-6">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl bg-${color}-500/10 flex items-center justify-center`}>
          <Icon className={`w-5 h-5 text-${color}-500`} />
        </div>
        <Badge variant={positive ? 'success' : 'warning'} className="text-xs">
          {positive ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
          {change}
        </Badge>
      </div>
      <p className="text-muted-foreground text-sm">{title}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </CardContent>
  </Card>
));
KPICard.displayName = 'KPICard';

interface ScoreData { overallScore: number; suggestions: string[] }
interface InvSummary { totalCurrentValue: number; totalGains: number; returnsPercent: number; allocation: Record<string, number> }
interface ExpData { categoryBreakdown: { _id: string; total: number }[]; dailyTrend: { _id: string; total: number }[] }

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [netWorth, setNetWorth] = useState(0);
  const [invSummary, setInvSummary] = useState<InvSummary | null>(null);
  const [score, setScore] = useState<ScoreData | null>(null);
  const [expenses, setExpenses] = useState<ExpData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    // All 4 requests fire simultaneously, cached for 60s
    const [nw, inv, sc, exp] = await Promise.allSettled([
      cachedGet<{ netWorth: number }>('/investments/networth', 60000),
      cachedGet<{ summary: InvSummary }>('/investments', 60000),
      cachedGet<{ score: ScoreData }>('/score', 300000),
      cachedGet<ExpData>('/expenses/analytics?period=monthly', 60000),
    ]);

    if (nw.status === 'fulfilled') setNetWorth((nw.value as any).netWorth || 0);
    if (inv.status === 'fulfilled') setInvSummary((inv.value as any).summary || null);
    if (sc.status === 'fulfilled') setScore((sc.value as any).score || null);
    if (exp.status === 'fulfilled') setExpenses(exp.value as any || null);
    setLoading(false);
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  const monthlySavings = (user?.monthlyIncome || 0) - (user?.monthlyExpenses || 0);
  const savingsRate = user?.monthlyIncome ? Math.round((monthlySavings / user.monthlyIncome) * 100) : 0;
  const overallScore = score?.overallScore ?? 0;
  const scoreLabel = overallScore >= 70 ? 'Good' : overallScore >= 50 ? 'Fair' : 'Needs work';

  const allocationData = invSummary?.allocation
    ? Object.entries(invSummary.allocation).map(([name, value]) => ({ name, value }))
    : [];

  const trendData = expenses?.dailyTrend?.slice(-14).map((d) => ({
    date: d._id.slice(5),
    amount: d.total,
  })) || [];

  const totalMonthlySpend = expenses?.categoryBreakdown?.reduce((s, c) => s + c.total, 0) || user?.monthlyExpenses || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Financial Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Your complete money overview</p>
        </div>
        <Link href="/chat" className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 text-sm hover:bg-violet-500/20 transition-colors">
          <Zap className="w-4 h-4" /> Ask AI Mentor
        </Link>
      </div>

      {/* KPI Cards */}
      {loading ? <KPISkeleton /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'Net Worth', value: formatNumber(netWorth), change: `+${invSummary?.returnsPercent?.toFixed(1) ?? 0}%`, positive: true, icon: Wallet, color: 'violet' },
            { title: 'Monthly Income', value: formatCurrency(user?.monthlyIncome || 0), change: `${savingsRate}% saved`, positive: true, icon: TrendingUp, color: 'cyan' },
            { title: 'Monthly Expenses', value: formatCurrency(totalMonthlySpend), change: 'This month', positive: false, icon: TrendingDown, color: 'orange' },
            { title: 'Health Score', value: `${overallScore}/100`, change: scoreLabel, positive: overallScore >= 60, icon: Shield, color: 'green' },
          ].map((card, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, duration: 0.3 }}>
              <KPICard {...card} />
            </motion.div>
          ))}
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">Expense Trend (Last 14 Days)</CardTitle></CardHeader>
          <CardContent>
            {loading ? <ChartSkeleton /> : (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6b7280' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
                  <Tooltip formatter={(v: number) => [formatCurrency(v), 'Expenses']} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px' }} />
                  <Area type="monotone" dataKey="amount" stroke="#8b5cf6" fill="url(#expGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Portfolio Allocation</CardTitle></CardHeader>
          <CardContent>
            {loading ? <ChartSkeleton /> : allocationData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={150}>
                  <PieChart>
                    <Pie data={allocationData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                      {allocationData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => [formatCurrency(v), '']} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-2">
                  {allocationData.slice(0, 4).map((item, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-muted-foreground capitalize">{item.name}</span>
                      </div>
                      <span className="font-medium">{formatNumber(item.value)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-[200px] flex flex-col items-center justify-center text-muted-foreground">
                <Target className="w-8 h-8 mb-2 opacity-50" />
                <p className="text-sm">No investments yet</p>
                <Link href="/investments" className="text-violet-400 text-xs mt-1 hover:underline">Add investments →</Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Health Score + AI Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              Money Health Score
              <span className={`text-2xl font-bold ${getScoreColor(overallScore)}`}>{overallScore}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              [...Array(4)].map((_, i) => <div key={i} className="h-6 rounded bg-accent animate-pulse" />)
            ) : (
              [
                { label: 'Emergency Fund', key: 'emergencyFund' },
                { label: 'Insurance', key: 'insurance' },
                { label: 'Debt Health', key: 'debtHealth' },
                { label: 'Investments', key: 'investmentDiversification' },
              ].map((item) => {
                const s = (score as unknown as Record<string, number>)?.[item.key] ?? 0;
                return (
                  <div key={item.key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">{item.label}</span>
                      <span className={getScoreColor(s)}>{s}</span>
                    </div>
                    <Progress value={s} className="h-1.5" />
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-4 h-4 text-violet-400" /> AI Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              [...Array(3)].map((_, i) => <div key={i} className="h-12 rounded-xl bg-accent animate-pulse" />)
            ) : (
              (score?.suggestions?.length ? score.suggestions : [
                'Set up an emergency fund of 6 months expenses',
                'Start a SIP in ELSS to save tax under 80C',
                'Get term insurance for adequate coverage',
              ]).slice(0, 4).map((s, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-violet-500/5 border border-violet-500/10">
                  <div className="w-5 h-5 rounded-full bg-violet-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-violet-400 text-xs font-bold">{i + 1}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{s}</p>
                </div>
              ))
            )}
            <Link href="/chat" className="block text-center text-sm text-violet-400 hover:text-violet-300 mt-2">
              Ask AI for more insights →
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Spending breakdown */}
      {!loading && expenses?.categoryBreakdown && expenses.categoryBreakdown.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">This Month&apos;s Spending</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {expenses.categoryBreakdown.slice(0, 8).map((cat, i) => (
                <div key={i} className="p-4 rounded-xl bg-accent/50 border border-border">
                  <p className="text-sm text-muted-foreground">{cat._id}</p>
                  <p className="text-lg font-bold mt-1">{formatCurrency(cat.total)}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
