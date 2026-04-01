'use client';
import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import api from '@/lib/api';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

const COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#6366f1'];
const INV_TYPES = ['mutual_fund', 'stocks', 'fd', 'ppf', 'nps', 'gold', 'real_estate', 'crypto', 'bonds', 'other'];
const CATEGORIES = ['equity', 'debt', 'hybrid', 'gold', 'real_estate', 'other'];

interface Investment {
  _id: string;
  name: string;
  type: string;
  amount: number;
  currentValue: number;
  category: string;
  purchaseDate: string;
}

interface Summary {
  totalInvested: number;
  totalCurrentValue: number;
  totalGains: number;
  returnsPercent: number;
  allocation: Record<string, number>;
}

export default function InvestmentsPage() {
  const { toast } = useToast();
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'mutual_fund', amount: '', currentValue: '', category: 'equity', purchaseDate: new Date().toISOString().split('T')[0] });

  const fetchData = useCallback(async () => {
    try {
      const { data } = await api.get('/investments');
      setInvestments(data.investments);
      setSummary(data.summary);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async () => {
    try {
      await api.post('/investments', { ...form, amount: Number(form.amount), currentValue: Number(form.currentValue) });
      toast({ title: 'Investment added' });
      setShowAdd(false);
      fetchData();
    } catch {
      toast({ title: 'Failed to add investment' } as Parameters<typeof toast>[0]);
    }
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/investments/${id}`);
    fetchData();
    toast({ title: 'Investment removed' });
  };

  const allocationData = summary?.allocation
    ? Object.entries(summary.allocation).map(([name, value]) => ({ name, value }))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Investments</h1>
          <p className="text-muted-foreground text-sm mt-1">Track your wealth growth</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="bg-gradient-to-r from-violet-600 to-cyan-600 border-0">
          <Plus className="w-4 h-4 mr-2" /> Add Investment
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Invested', value: formatNumber(summary?.totalInvested || 0), color: 'text-foreground' },
          { label: 'Current Value', value: formatNumber(summary?.totalCurrentValue || 0), color: 'text-cyan-400' },
          { label: 'Total Gains', value: formatNumber(summary?.totalGains ?? 0), color: (summary?.totalGains ?? 0) >= 0 ? 'text-green-400' : 'text-red-400' },
          { label: 'Returns', value: `${summary?.returnsPercent?.toFixed(2) ?? 0}%`, color: (summary?.returnsPercent ?? 0) >= 0 ? 'text-green-400' : 'text-red-400' },
        ].map((item, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <p className="text-muted-foreground text-sm">{item.label}</p>
              <p className={`text-2xl font-bold mt-1 ${item.color}`}>{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Allocation Chart */}
        <Card>
          <CardHeader><CardTitle className="text-base">Asset Allocation</CardTitle></CardHeader>
          <CardContent>
            {allocationData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={allocationData} cx="50%" cy="50%" outerRadius={80} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {allocationData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => [formatCurrency(v), '']} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <TrendingUp className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No investments yet</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Holdings List */}
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">Holdings</CardTitle></CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-16 rounded-xl bg-accent shimmer" />)}</div>
            ) : investments.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <TrendingUp className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>No investments added yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {investments.map((inv, i) => {
                  const gain = inv.currentValue - inv.amount;
                  const gainPct = inv.amount > 0 ? (gain / inv.amount) * 100 : 0;
                  return (
                    <motion.div key={inv._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                      className="flex items-center justify-between p-4 rounded-xl bg-accent/30 hover:bg-accent/50 transition-colors group">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
                          <TrendingUp className="w-5 h-5 text-violet-400" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{inv.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge variant="outline" className="text-xs py-0">{inv.type.replace('_', ' ')}</Badge>
                            <Badge variant="secondary" className="text-xs py-0">{inv.category}</Badge>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-bold text-sm">{formatCurrency(inv.currentValue)}</p>
                          <p className={`text-xs ${gainPct >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {gainPct >= 0 ? '+' : ''}{gainPct.toFixed(2)}%
                          </p>
                        </div>
                        <button onClick={() => handleDelete(inv._id)} className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-red-400">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Investment</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-muted-foreground mb-1.5">Investment Name</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Axis Bluechip Fund" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-muted-foreground mb-1.5">Type</label>
                <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {INV_TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </Select>
              </div>
              <div>
                <label className="block text-sm text-muted-foreground mb-1.5">Category</label>
                <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-muted-foreground mb-1.5">Invested Amount (₹)</label>
                <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="50000" />
              </div>
              <div>
                <label className="block text-sm text-muted-foreground mb-1.5">Current Value (₹)</label>
                <Input type="number" value={form.currentValue} onChange={(e) => setForm({ ...form, currentValue: e.target.value })} placeholder="58000" />
              </div>
            </div>
            <div>
              <label className="block text-sm text-muted-foreground mb-1.5">Purchase Date</label>
              <Input type="date" value={form.purchaseDate} onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleAdd} className="bg-gradient-to-r from-violet-600 to-cyan-600 border-0">Add Investment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
