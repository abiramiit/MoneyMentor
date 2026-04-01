'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts';
import api from '@/lib/api';
import { getScoreColor, getScoreBg } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface Score {
  overallScore: number;
  emergencyFundScore: number;
  insuranceScore: number;
  debtHealthScore: number;
  investmentDiversificationScore: number;
  taxEfficiencyScore: number;
  retirementReadinessScore: number;
  suggestions: string[];
}

const scoreLabels = [
  { key: 'emergencyFundScore', label: 'Emergency Fund', icon: '🏦' },
  { key: 'insuranceScore', label: 'Insurance', icon: '🛡️' },
  { key: 'debtHealthScore', label: 'Debt Health', icon: '💳' },
  { key: 'investmentDiversificationScore', label: 'Investments', icon: '📈' },
  { key: 'taxEfficiencyScore', label: 'Tax Efficiency', icon: '📋' },
  { key: 'retirementReadinessScore', label: 'Retirement', icon: '🎯' },
];

export default function ScorePage() {
  const { toast } = useToast();
  const [score, setScore] = useState<Score | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchScore = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/score');
      setScore(data.score);
    } catch {
      toast({ title: 'Failed to calculate score' } as Parameters<typeof toast>[0]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchScore(); }, []);

  const radarData = score ? scoreLabels.map((item) => ({
    subject: item.label,
    score: (score as unknown as Record<string, number>)[item.key] || 0,
    fullMark: 100,
  })) : [];

  const getScoreLabel = (s: number) => s >= 80 ? 'Excellent' : s >= 60 ? 'Good' : s >= 40 ? 'Fair' : 'Needs Work';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Shield className="w-6 h-6 text-green-400" /> Money Health Score</h1>
          <p className="text-muted-foreground text-sm mt-1">AI-powered financial wellness assessment</p>
        </div>
        <Button onClick={fetchScore} disabled={loading} variant="outline">
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Recalculate
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 rounded-2xl bg-card border border-border shimmer" />
          <div className="h-80 rounded-2xl bg-card border border-border shimmer" />
        </div>
      ) : score ? (
        <>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <Card className="bg-gradient-to-br from-violet-500/10 to-cyan-500/10 border-violet-500/20">
              <CardContent className="p-8 text-center">
                <div className="relative inline-flex items-center justify-center mb-4">
                  <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
                    <circle cx="60" cy="60" r="50" fill="none" stroke="url(#scoreGrad)" strokeWidth="10"
                      strokeDasharray={`${(score.overallScore / 100) * 314} 314`} strokeLinecap="round" />
                    <defs>
                      <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#06b6d4" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute text-center">
                    <p className="text-4xl font-bold">{score.overallScore}</p>
                    <p className="text-xs text-muted-foreground">/ 100</p>
                  </div>
                </div>
                <p className={`text-xl font-semibold ${getScoreColor(score.overallScore)}`}>{getScoreLabel(score.overallScore)}</p>
                <p className="text-muted-foreground text-sm mt-1">Overall Financial Health</p>
              </CardContent>
            </Card>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-base">Score Breakdown</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="rgba(255,255,255,0.1)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#6b7280' }} />
                    <Radar name="Score" dataKey="score" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.2} strokeWidth={2} />
                    <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px' }} />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Individual Scores</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {scoreLabels.map((item) => {
                  const s = (score as unknown as Record<string, number>)[item.key] || 0;
                  return (
                    <div key={item.key}>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span>{item.icon}</span>
                          <span className="text-sm">{item.label}</span>
                        </div>
                        <span className={`text-sm font-bold ${getScoreColor(s)}`}>{s}</span>
                      </div>
                      <div className="relative h-2 bg-secondary rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${s}%` }}
                          transition={{ duration: 0.8, delay: 0.2 }}
                          className={`h-full rounded-full ${getScoreBg(s)}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          {score.suggestions.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">AI Improvement Suggestions</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {score.suggestions.map((s, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                      className="flex items-start gap-3 p-4 rounded-xl bg-violet-500/5 border border-violet-500/10">
                      <div className="w-6 h-6 rounded-full bg-violet-500/20 flex items-center justify-center flex-shrink-0">
                        <span className="text-violet-400 text-xs font-bold">{i + 1}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{s}</p>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      ) : null}
    </div>
  );
}
