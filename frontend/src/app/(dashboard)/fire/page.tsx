'use client';
import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Flame, Target, TrendingUp, Plus, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api, { cachedGet } from '@/lib/api';
import { formatNumber, formatCurrency } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface FirePlan { retirementCorpus: number; currentPortfolio: number; requiredSIP: number; yearsToRetirement: number; monthlySavings: number; milestones: { year: number; portfolioValue: number }[]; aiAdvice: string; assetAllocation: { equity: number; debt: number; gold: number } }
interface Goal { _id: string; title: string; type: string; targetAmount: number; currentAmount: number; targetDate: string; priority: string }

export default function FirePage() {
  const { toast } = useToast();
  const [plan, setPlan] = useState<FirePlan | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showGoal, setShowGoal] = useState(false);
  const [goalForm, setGoalForm] = useState({ title: '', type: 'retirement', targetAmount: '', currentAmount: '0', targetDate: '', priority: 'medium' });

  const fetchData = useCallback(async () => {
    try {
      // Goals load instantly from cache; FIRE plan cached 10 min
      const [planRes, goalsRes] = await Promise.all([
        cachedGet<{ plan: FirePlan }>('/fire/plan', 600000),
        cachedGet<{ goals: Goal[] }>('/fire/goals', 60000),
      ]);
      setPlan((planRes as any).plan);
      setGoals((goalsRes as any).goals || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAddGoal = async () => {
    try {
      const { data } = await api.post('/fire/goals', { ...goalForm, targetAmount: Number(goalForm.targetAmount), currentAmount: Number(goalForm.currentAmount) });
      setGoals((prev) => [...prev, data.goal]);
      toast({ title: 'Goal added!' });
      setShowGoal(false);
      setGoalForm({ title: '', type: 'retirement', targetAmount: '', currentAmount: '0', targetDate: '', priority: 'medium' });
    } catch {
      toast({ title: 'Failed to add goal' } as Parameters<typeof toast>[0]);
    }
  };

  const handleDeleteGoal = useCallback(async (id: string) => {
    setGoals((prev) => prev.filter((g) => g._id !== id));
    await api.delete(`/fire/goals/${id}`).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Flame className="w-6 h-6 text-orange-400" /> FIRE Path Planner</h1>
          <p className="text-muted-foreground text-sm mt-1">Financial Independence, Retire Early</p>
        </div>
        <Button onClick={() => setShowGoal(true)} className="bg-gradient-to-r from-violet-600 to-cyan-600 border-0">
          <Plus className="w-4 h-4 mr-2" /> Add Goal
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 rounded-2xl bg-card border border-border animate-pulse" />)}
        </div>
      ) : plan && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { label: 'Retirement Corpus', value: formatNumber(plan.retirementCorpus), color: 'text-violet-400' },
              { label: 'Current Portfolio', value: formatNumber(plan.currentPortfolio), color: 'text-cyan-400' },
              { label: 'Required SIP', value: `${formatCurrency(plan.requiredSIP)}/mo`, color: 'text-green-400' },
              { label: 'Years to FIRE', value: `${plan.yearsToRetirement} yrs`, color: 'text-orange-400' },
            ].map((item, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
                <Card><CardContent className="p-6"><p className="text-muted-foreground text-sm">{item.label}</p><p className={`text-2xl font-bold mt-1 ${item.color}`}>{item.value}</p></CardContent></Card>
              </motion.div>
            ))}
          </div>

          {plan.milestones.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Wealth Growth Projection</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={plan.milestones}>
                    <defs>
                      <linearGradient id="wealthGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#6b7280' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} tickFormatter={(v) => formatNumber(v)} />
                    <Tooltip formatter={(v: number) => [formatNumber(v), 'Portfolio Value']} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px' }} />
                    <Area type="monotone" dataKey="portfolioValue" stroke="#8b5cf6" fill="url(#wealthGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-base">Recommended Asset Allocation</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(plan.assetAllocation).map(([asset, pct]) => (
                  <div key={asset}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="capitalize text-muted-foreground">{asset}</span>
                      <span className="font-medium">{pct}%</span>
                    </div>
                    <Progress value={pct} className="h-2" />
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><TrendingUp className="w-4 h-4 text-violet-400" /> AI Advice</CardTitle></CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line max-h-48 overflow-y-auto">{plan.aiAdvice}</div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Target className="w-4 h-4 text-cyan-400" /> Financial Goals</CardTitle></CardHeader>
        <CardContent>
          {goals.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Target className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No goals yet. Add your first financial goal!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {goals.map((goal) => {
                const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
                return (
                  <div key={goal._id} className="p-4 rounded-xl bg-accent/30 group">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-medium">{goal.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Target: {new Date(goal.targetDate).toLocaleDateString('en-IN')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${goal.priority === 'high' ? 'bg-red-500/10 text-red-400' : goal.priority === 'medium' ? 'bg-yellow-500/10 text-yellow-400' : 'bg-green-500/10 text-green-400'}`}>{goal.priority}</span>
                        <button onClick={() => handleDeleteGoal(goal._id)} className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-muted-foreground">{formatCurrency(goal.currentAmount)} saved</span>
                      <span className="font-medium">{formatCurrency(goal.targetAmount)} goal</span>
                    </div>
                    <Progress value={Math.min(progress, 100)} className="h-2" />
                    <p className="text-xs text-muted-foreground mt-1">{progress.toFixed(1)}% complete</p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showGoal} onOpenChange={setShowGoal}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Financial Goal</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><label className="block text-sm text-muted-foreground mb-1.5">Goal Title</label><Input value={goalForm.title} onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })} placeholder="Buy a house in Mumbai" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm text-muted-foreground mb-1.5">Type</label><Select value={goalForm.type} onChange={(e) => setGoalForm({ ...goalForm, type: e.target.value })}>{['retirement','house','car','education','travel','emergency_fund','wedding','other'].map((t) => <option key={t} value={t}>{t.replace('_',' ')}</option>)}</Select></div>
              <div><label className="block text-sm text-muted-foreground mb-1.5">Priority</label><Select value={goalForm.priority} onChange={(e) => setGoalForm({ ...goalForm, priority: e.target.value })}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></Select></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm text-muted-foreground mb-1.5">Target Amount (₹)</label><Input type="number" value={goalForm.targetAmount} onChange={(e) => setGoalForm({ ...goalForm, targetAmount: e.target.value })} placeholder="5000000" /></div>
              <div><label className="block text-sm text-muted-foreground mb-1.5">Current Savings (₹)</label><Input type="number" value={goalForm.currentAmount} onChange={(e) => setGoalForm({ ...goalForm, currentAmount: e.target.value })} placeholder="200000" /></div>
            </div>
            <div><label className="block text-sm text-muted-foreground mb-1.5">Target Date</label><Input type="date" value={goalForm.targetDate} onChange={(e) => setGoalForm({ ...goalForm, targetDate: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGoal(false)}>Cancel</Button>
            <Button onClick={handleAddGoal} className="bg-gradient-to-r from-violet-600 to-cyan-600 border-0">Add Goal</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
