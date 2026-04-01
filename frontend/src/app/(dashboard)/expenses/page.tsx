'use client';
import { useEffect, useState, useCallback, useRef, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, TrendingDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api, { cachedGet, bustClientCache } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

const CATEGORIES = ['Food','Travel','Rent','Bills','Shopping','Investments','EMIs','Insurance','Healthcare','Entertainment','Education','Other'];
const PAYMENT_METHODS = ['upi','card','cash','netbanking','other'];

interface Expense { _id: string; amount: number; category: string; description: string; date: string; paymentMethod: string; aiDetected: boolean }
interface Analytics { categoryBreakdown: { _id: string; total: number }[]; totalSpent: number }

const EMOJI: Record<string, string> = { Food:'🍔', Travel:'✈️', Rent:'🏠', Bills:'⚡', Shopping:'🛍️', Investments:'📈', EMIs:'🏦', Insurance:'🛡️', Healthcare:'💊', Entertainment:'🎬', Education:'📚', Other:'💰' };

// Memoized expense row — only re-renders when its own data changes
const ExpenseRow = memo(({ expense, onDelete }: { expense: Expense; onDelete: (id: string) => void }) => (
  <motion.div layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
    className="flex items-center justify-between p-4 rounded-xl bg-accent/30 hover:bg-accent/50 transition-colors group">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-lg">
        {EMOJI[expense.category] || '💰'}
      </div>
      <div>
        <p className="font-medium text-sm">{expense.description}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <Badge variant="outline" className="text-xs py-0">{expense.category}</Badge>
          <span className="text-xs text-muted-foreground">{new Date(expense.date).toLocaleDateString('en-IN')}</span>
          {expense.aiDetected && <Badge variant="secondary" className="text-xs py-0">AI</Badge>}
        </div>
      </div>
    </div>
    <div className="flex items-center gap-3">
      <span className="font-bold text-red-400">{formatCurrency(expense.amount)}</span>
      <button onClick={() => onDelete(expense._id)} className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-red-400">
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  </motion.div>
));
ExpenseRow.displayName = 'ExpenseRow';

export default function ExpensesPage() {
  const { toast } = useToast();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [period, setPeriod] = useState('monthly');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ amount: '', category: 'Food', description: '', date: new Date().toISOString().split('T')[0], paymentMethod: 'upi' });
  const descRef = useRef<HTMLInputElement>(null);

  const fetchData = useCallback(async () => {
    try {
      const [expRes, analyticsRes] = await Promise.all([
        cachedGet<{ expenses: Expense[] }>('/expenses?limit=50', 30000),
        cachedGet<Analytics>(`/expenses/analytics?period=${period}`, 30000),
      ]);
      setExpenses((expRes as any).expenses || []);
      setAnalytics(analyticsRes as any);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async () => {
    if (!form.amount || !form.description) return;
    setSaving(true);

    // Optimistic update — add to UI immediately
    const tempId = `temp-${Date.now()}`;
    const optimistic: Expense = { _id: tempId, amount: Number(form.amount), category: form.category, description: form.description, date: form.date, paymentMethod: form.paymentMethod, aiDetected: false };
    setExpenses((prev) => [optimistic, ...prev]);
    setShowAdd(false);

    try {
      const { data } = await api.post('/expenses', { ...form, amount: Number(form.amount) });
      // Replace temp with real
      setExpenses((prev) => prev.map((e) => e._id === tempId ? data.expense : e));
      bustClientCache('/expenses');
      toast({ title: '✓ Expense added', description: `₹${form.amount} for ${form.description}` });
      setForm({ amount: '', category: 'Food', description: '', date: new Date().toISOString().split('T')[0], paymentMethod: 'upi' });
      // Refresh analytics in background
      cachedGet<Analytics>(`/expenses/analytics?period=${period}`, 0).then((r) => setAnalytics(r as any)).catch(() => {});
    } catch {
      // Rollback optimistic update
      setExpenses((prev) => prev.filter((e) => e._id !== tempId));
      toast({ title: 'Failed to add expense' } as Parameters<typeof toast>[0]);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = useCallback(async (id: string) => {
    // Optimistic remove
    setExpenses((prev) => prev.filter((e) => e._id !== id));
    try {
      await api.delete(`/expenses/${id}`);
      bustClientCache('/expenses');
      toast({ title: 'Expense deleted' });
    } catch {
      toast({ title: 'Delete failed' } as Parameters<typeof toast>[0]);
      fetchData(); // restore on failure
    }
  }, [fetchData, toast]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Expense Tracker</h1>
          <p className="text-muted-foreground text-sm mt-1">Track and analyze your spending</p>
        </div>
        <div className="flex gap-3">
          <Select value={period} onChange={(e) => setPeriod(e.target.value)} className="w-36">
            <option value="weekly">This Week</option>
            <option value="monthly">This Month</option>
            <option value="yearly">This Year</option>
          </Select>
          <Button onClick={() => { setShowAdd(true); setTimeout(() => descRef.current?.focus(), 100); }} className="bg-gradient-to-r from-violet-600 to-cyan-600 border-0">
            <Plus className="w-4 h-4 mr-2" /> Add Expense
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {loading ? [...Array(3)].map((_, i) => <div key={i} className="h-24 rounded-2xl bg-card border border-border animate-pulse" />) : (
          <>
            <Card><CardContent className="p-6"><p className="text-muted-foreground text-sm">Total Spent</p><p className="text-3xl font-bold mt-1 text-red-400">{formatCurrency(analytics?.totalSpent || 0)}</p></CardContent></Card>
            <Card><CardContent className="p-6"><p className="text-muted-foreground text-sm">Transactions</p><p className="text-3xl font-bold mt-1">{expenses.length}</p></CardContent></Card>
            <Card><CardContent className="p-6"><p className="text-muted-foreground text-sm">Top Category</p><p className="text-3xl font-bold mt-1 text-violet-400">{analytics?.categoryBreakdown?.[0]?._id || '—'}</p></CardContent></Card>
          </>
        )}
      </div>

      {/* Chart */}
      {!loading && analytics?.categoryBreakdown && analytics.categoryBreakdown.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Spending by Category</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={analytics.categoryBreakdown} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6b7280' }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
                <YAxis type="category" dataKey="_id" tick={{ fontSize: 11, fill: '#6b7280' }} width={80} />
                <Tooltip formatter={(v: number) => [formatCurrency(v), 'Amount']} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px' }} />
                <Bar dataKey="total" radius={[0, 6, 6, 0]} fill="#8b5cf6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Transactions */}
      <Card>
        <CardHeader><CardTitle className="text-base">Recent Transactions</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-16 rounded-xl bg-accent animate-pulse" />)}</div>
          ) : expenses.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <TrendingDown className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No expenses yet. Add your first expense!</p>
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              <div className="space-y-2">
                {expenses.map((expense) => (
                  <ExpenseRow key={expense._id} expense={expense} onDelete={handleDelete} />
                ))}
              </div>
            </AnimatePresence>
          )}
        </CardContent>
      </Card>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-muted-foreground mb-1.5">Description</label>
              <Input ref={descRef} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Lunch at restaurant" onKeyDown={(e) => e.key === 'Enter' && handleAdd()} />
            </div>
            <div>
              <label className="block text-sm text-muted-foreground mb-1.5">Amount (₹)</label>
              <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="500" onKeyDown={(e) => e.key === 'Enter' && handleAdd()} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-muted-foreground mb-1.5">Category</label>
                <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </div>
              <div>
                <label className="block text-sm text-muted-foreground mb-1.5">Payment</label>
                <Select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                </Select>
              </div>
            </div>
            <div>
              <label className="block text-sm text-muted-foreground mb-1.5">Date</label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={saving || !form.amount || !form.description} className="bg-gradient-to-r from-violet-600 to-cyan-600 border-0">
              {saving ? 'Adding...' : 'Add Expense'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
