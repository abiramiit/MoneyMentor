'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Upload, Calculator, TrendingDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface TaxAnalysis {
  taxOldRegime: number;
  taxNewRegime: number;
  recommendedRegime: 'old' | 'new';
  taxSavings: number;
  taxableIncomeOld: number;
  taxableIncomeNew: number;
  missingDeductions: { section80C: number; section80D: number; nps: number };
  suggestions: string[];
}

export default function TaxPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<TaxAnalysis | null>(null);
  const [form, setForm] = useState({
    financialYear: '2024-2025',
    grossSalary: '', basicSalary: '', hra: '', lta: '',
    deductions: { section80C: '', section80D: '', nps: '', homeLoanInterest: '', hraExemption: '', elss: '', ppf: '', lifeInsurance: '' },
  });

  const handleCalculate = async () => {
    setLoading(true);
    try {
      const payload = {
        ...form,
        grossSalary: Number(form.grossSalary),
        basicSalary: Number(form.basicSalary),
        hra: Number(form.hra),
        lta: Number(form.lta),
        deductions: Object.fromEntries(Object.entries(form.deductions).map(([k, v]) => [k, Number(v)])),
      };
      const { data } = await api.post('/tax', payload);
      setAnalysis(data.analysis);
      toast({ title: 'Tax analysis complete!' });
    } catch {
      toast({ title: 'Calculation failed' } as Parameters<typeof toast>[0]);
    } finally {
      setLoading(false);
    }
  };

  const handleForm16Upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('form16', file);
    try {
      const { data } = await api.post('/tax/upload-form16', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (data.grossSalary) setForm((prev) => ({ ...prev, grossSalary: data.grossSalary.toString() }));
      toast({ title: 'Form 16 parsed!', description: `Gross salary: ${formatCurrency(data.grossSalary)}` });
    } catch {
      toast({ title: 'Failed to parse Form 16' } as Parameters<typeof toast>[0]);
    }
  };

  const updateDeduction = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, deductions: { ...prev.deductions, [key]: value } }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><FileText className="w-6 h-6 text-cyan-400" /> Tax Wizard</h1>
        <p className="text-muted-foreground text-sm mt-1">India-specific tax optimization for FY {form.financialYear}</p>
      </div>

      <Tabs defaultValue="calculator">
        <TabsList>
          <TabsTrigger value="calculator">Tax Calculator</TabsTrigger>
          <TabsTrigger value="upload">Upload Form 16</TabsTrigger>
        </TabsList>

        <TabsContent value="calculator">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Input Form */}
            <Card>
              <CardHeader><CardTitle className="text-base">Salary Details</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm text-muted-foreground mb-1.5">Gross Annual Salary (₹)</label>
                  <Input type="number" value={form.grossSalary} onChange={(e) => setForm({ ...form, grossSalary: e.target.value })} placeholder="1200000" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-muted-foreground mb-1.5">Basic Salary (₹)</label>
                    <Input type="number" value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} placeholder="600000" />
                  </div>
                  <div>
                    <label className="block text-sm text-muted-foreground mb-1.5">HRA Received (₹)</label>
                    <Input type="number" value={form.hra} onChange={(e) => setForm({ ...form, hra: e.target.value })} placeholder="240000" />
                  </div>
                </div>

                <div className="border-t border-border pt-4">
                  <p className="text-sm font-medium mb-3">Deductions</p>
                  <div className="space-y-3">
                    {[
                      { key: 'section80C', label: '80C (ELSS/PPF/LIC)', max: 150000 },
                      { key: 'section80D', label: '80D (Health Insurance)', max: 25000 },
                      { key: 'nps', label: 'NPS 80CCD(1B)', max: 50000 },
                      { key: 'homeLoanInterest', label: 'Home Loan Interest', max: 200000 },
                      { key: 'hraExemption', label: 'HRA Exemption', max: 0 },
                    ].map((item) => (
                      <div key={item.key}>
                        <label className="block text-xs text-muted-foreground mb-1">{item.label} {item.max > 0 && `(max ₹${(item.max / 100000).toFixed(1)}L)`}</label>
                        <Input type="number" value={form.deductions[item.key as keyof typeof form.deductions]} onChange={(e) => updateDeduction(item.key, e.target.value)} placeholder="0" className="h-9" />
                      </div>
                    ))}
                  </div>
                </div>

                <Button onClick={handleCalculate} disabled={loading || !form.grossSalary} className="w-full bg-gradient-to-r from-violet-600 to-cyan-600 border-0">
                  <Calculator className="w-4 h-4 mr-2" />
                  {loading ? 'Calculating...' : 'Calculate Tax'}
                </Button>
              </CardContent>
            </Card>

            {/* Results */}
            <div className="space-y-4">
              {analysis ? (
                <>
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                    <Card className={`border-2 ${analysis.recommendedRegime === 'old' ? 'border-green-500/30' : 'border-cyan-500/30'}`}>
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between mb-4">
                          <p className="font-semibold">Recommended: {analysis.recommendedRegime === 'old' ? 'Old Regime' : 'New Regime'}</p>
                          <span className="px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-sm font-medium">
                            Save {formatCurrency(analysis.taxSavings)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className={`p-4 rounded-xl ${analysis.recommendedRegime === 'old' ? 'bg-green-500/10 border border-green-500/20' : 'bg-accent/50'}`}>
                            <p className="text-xs text-muted-foreground">Old Regime Tax</p>
                            <p className="text-xl font-bold mt-1">{formatCurrency(analysis.taxOldRegime)}</p>
                            <p className="text-xs text-muted-foreground mt-1">Taxable: {formatCurrency(analysis.taxableIncomeOld)}</p>
                          </div>
                          <div className={`p-4 rounded-xl ${analysis.recommendedRegime === 'new' ? 'bg-cyan-500/10 border border-cyan-500/20' : 'bg-accent/50'}`}>
                            <p className="text-xs text-muted-foreground">New Regime Tax</p>
                            <p className="text-xl font-bold mt-1">{formatCurrency(analysis.taxNewRegime)}</p>
                            <p className="text-xs text-muted-foreground mt-1">Taxable: {formatCurrency(analysis.taxableIncomeNew)}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>

                  {/* Missing Deductions */}
                  {Object.values(analysis.missingDeductions).some((v) => v > 0) && (
                    <Card>
                      <CardHeader><CardTitle className="text-base flex items-center gap-2"><TrendingDown className="w-4 h-4 text-orange-400" /> Unused Deductions</CardTitle></CardHeader>
                      <CardContent className="space-y-3">
                        {analysis.missingDeductions.section80C > 0 && (
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-muted-foreground">80C Remaining</span>
                              <span className="text-orange-400">{formatCurrency(analysis.missingDeductions.section80C)}</span>
                            </div>
                            <Progress value={100 - (analysis.missingDeductions.section80C / 150000) * 100} className="h-1.5" />
                          </div>
                        )}
                        {analysis.missingDeductions.section80D > 0 && (
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-muted-foreground">80D Remaining</span>
                              <span className="text-orange-400">{formatCurrency(analysis.missingDeductions.section80D)}</span>
                            </div>
                            <Progress value={100 - (analysis.missingDeductions.section80D / 25000) * 100} className="h-1.5" />
                          </div>
                        )}
                        {analysis.missingDeductions.nps > 0 && (
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-muted-foreground">NPS 80CCD(1B) Remaining</span>
                              <span className="text-orange-400">{formatCurrency(analysis.missingDeductions.nps)}</span>
                            </div>
                            <Progress value={100 - (analysis.missingDeductions.nps / 50000) * 100} className="h-1.5" />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Suggestions */}
                  {analysis.suggestions.length > 0 && (
                    <Card>
                      <CardHeader><CardTitle className="text-base">AI Tax Saving Tips</CardTitle></CardHeader>
                      <CardContent className="space-y-2">
                        {analysis.suggestions.map((s, i) => (
                          <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-violet-500/5 border border-violet-500/10">
                            <span className="text-violet-400 font-bold text-sm">{i + 1}</span>
                            <p className="text-sm text-muted-foreground">{s}</p>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                </>
              ) : (
                <Card>
                  <CardContent className="p-12 text-center text-muted-foreground">
                    <Calculator className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>Enter your salary details and click Calculate Tax to see your analysis</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="upload">
          <Card>
            <CardContent className="p-12">
              <div className="text-center">
                <div className="w-16 h-16 rounded-2xl bg-violet-500/10 flex items-center justify-center mx-auto mb-4">
                  <Upload className="w-8 h-8 text-violet-400" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Upload Form 16</h3>
                <p className="text-muted-foreground text-sm mb-6">Upload your Form 16 PDF to auto-fill salary details</p>
                <label className="cursor-pointer">
                  <input type="file" accept=".pdf" onChange={handleForm16Upload} className="hidden" />
                  <span className="px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 text-white font-medium hover:opacity-90 transition-opacity">
                    Choose PDF File
                  </span>
                </label>
                <p className="text-xs text-muted-foreground mt-4">Supports Form 16 Part A & B. Data is processed securely.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
