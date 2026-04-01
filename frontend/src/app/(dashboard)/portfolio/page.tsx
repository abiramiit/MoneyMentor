'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { PieChart as PieIcon, Upload, RefreshCw, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import api from '@/lib/api';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

const COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

interface Holding {
  _id: string;
  fundName: string;
  units: number;
  avgNav: number;
  currentNav: number;
  investedAmount: number;
  currentValue: number;
  xirr: number;
  category: string;
  expenseRatio: number;
  source: string;
}

interface Summary {
  totalInvested: number;
  totalCurrentValue: number;
  totalGains: number;
  returnsPercent: number;
  categoryAllocation: Record<string, number>;
}

export default function PortfolioPage() {
  const { toast } = useToast();
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [loading, setLoading] = useState(true);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await api.get('/portfolio');
        setHoldings(data.holdings);
        setSummary(data.summary);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, source: 'cams' | 'kfintech') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('statement', file);
    formData.append('source', source);
    try {
      const { data } = await api.post('/portfolio/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setHoldings(data.holdings);
      toast({ title: `Parsed ${data.holdings.length} fund holdings` });
      const portfolioRes = await api.get('/portfolio');
      setSummary(portfolioRes.data.summary);
    } catch {
      toast({ title: 'Failed to parse statement' } as Parameters<typeof toast>[0]);
    } finally {
      setUploading(false);
    }
  };

  const handleAIAnalysis = async () => {
    setAnalysisLoading(true);
    try {
      const { data } = await api.get('/portfolio/rebalancing');
      setAiAnalysis(data.analysis);
    } catch {
      toast({ title: 'Analysis failed' } as Parameters<typeof toast>[0]);
    } finally {
      setAnalysisLoading(false);
    }
  };

  const allocationData = summary?.categoryAllocation
    ? Object.entries(summary.categoryAllocation).map(([name, value]) => ({ name, value }))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><PieIcon className="w-6 h-6 text-cyan-400" /> Portfolio X-Ray</h1>
          <p className="text-muted-foreground text-sm mt-1">Deep analysis of your mutual fund portfolio</p>
        </div>
        <Button onClick={handleAIAnalysis} disabled={analysisLoading || holdings.length === 0} variant="outline">
          <RefreshCw className={`w-4 h-4 mr-2 ${analysisLoading ? 'animate-spin' : ''}`} />
          AI Rebalancing
        </Button>
      </div>

      <Tabs defaultValue="holdings">
        <TabsList>
          <TabsTrigger value="holdings">Holdings</TabsTrigger>
          <TabsTrigger value="upload">Upload Statement</TabsTrigger>
          {aiAnalysis && <TabsTrigger value="analysis">AI Analysis</TabsTrigger>}
        </TabsList>

        <TabsContent value="holdings">
          {/* Summary */}
          {summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {[
                { label: 'Invested', value: formatNumber(summary.totalInvested) },
                { label: 'Current Value', value: formatNumber(summary.totalCurrentValue) },
                { label: 'Gains', value: formatNumber(summary.totalGains), color: summary.totalGains >= 0 ? 'text-green-400' : 'text-red-400' },
                { label: 'Returns', value: `${summary.returnsPercent?.toFixed(2)}%`, color: summary.returnsPercent >= 0 ? 'text-green-400' : 'text-red-400' },
              ].map((item, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                    <p className={`text-xl font-bold mt-1 ${item.color || ''}`}>{item.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {allocationData.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-base">Category Allocation</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={allocationData} cx="50%" cy="50%" outerRadius={70} paddingAngle={3} dataKey="value">
                        {allocationData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v: number) => [formatCurrency(v), '']} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1 mt-2">
                    {allocationData.map((item, i) => (
                      <div key={i} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                          <span className="text-muted-foreground capitalize">{item.name}</span>
                        </div>
                        <span>{formatNumber(item.value)}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className={allocationData.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}>
              <CardHeader><CardTitle className="text-base">Fund Holdings</CardTitle></CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-16 rounded-xl bg-accent shimmer" />)}</div>
                ) : holdings.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <PieIcon className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>No holdings found. Upload a CAMS or KFintech statement.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {holdings.map((h, i) => (
                      <motion.div key={h._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                        className="p-4 rounded-xl bg-accent/30 hover:bg-accent/50 transition-colors">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{h.fundName}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-xs py-0">{h.category}</Badge>
                              <Badge variant="secondary" className="text-xs py-0">{h.source.toUpperCase()}</Badge>
                            </div>
                          </div>
                          <div className="text-right ml-4">
                            <p className="font-bold text-sm">{formatCurrency(h.currentValue)}</p>
                            <p className={`text-xs ${h.xirr >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              XIRR: {h.xirr.toFixed(2)}%
                            </p>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 mt-3 text-xs text-muted-foreground">
                          <span>Units: {h.units.toFixed(3)}</span>
                          <span>Avg NAV: ₹{h.avgNav.toFixed(2)}</span>
                          <span>Invested: {formatCurrency(h.investedAmount)}</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="upload">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { source: 'cams' as const, title: 'CAMS Statement', desc: 'Upload your CAMS consolidated account statement PDF' },
              { source: 'kfintech' as const, title: 'KFintech Statement', desc: 'Upload your KFintech consolidated account statement PDF' },
            ].map((item) => (
              <Card key={item.source}>
                <CardContent className="p-8 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-violet-500/10 flex items-center justify-center mx-auto mb-4">
                    <Upload className="w-7 h-7 text-violet-400" />
                  </div>
                  <h3 className="font-semibold mb-2">{item.title}</h3>
                  <p className="text-muted-foreground text-sm mb-6">{item.desc}</p>
                  <label className="cursor-pointer">
                    <input type="file" accept=".pdf" onChange={(e) => handleUpload(e, item.source)} className="hidden" disabled={uploading} />
                    <span className={`px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 text-white font-medium hover:opacity-90 transition-opacity ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                      {uploading ? 'Parsing...' : 'Upload PDF'}
                    </span>
                  </label>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {aiAnalysis && (
          <TabsContent value="analysis">
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><TrendingUp className="w-4 h-4 text-violet-400" /> AI Rebalancing Recommendations</CardTitle></CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{aiAnalysis}</div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
