'use client';
import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Users, Link2, Copy, Check, TrendingUp, Heart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/use-toast';

interface PartnerData { id: string; linkedAt: string; income?: number; expenses?: number }

const JOINT_TIPS = [
  { icon: '🏠', title: 'HRA Optimisation', desc: 'The higher-earning partner should claim HRA to maximise exemption.' },
  { icon: '📈', title: 'NPS Matching', desc: 'Both partners investing in NPS doubles the 80CCD(1B) benefit to ₹1L.' },
  { icon: '🛡️', title: 'Joint Insurance', desc: 'Family floater health plan covers both at lower premium than two individual plans.' },
  { icon: '💰', title: 'Joint SIP', desc: 'Split SIPs across both folios to diversify and optimise tax on redemption.' },
  { icon: '📋', title: 'Tax Regime', desc: 'Each partner can independently choose Old or New regime — pick what saves more.' },
  { icon: '🎯', title: 'Goal Allocation', desc: 'Assign specific goals to each partner to track progress independently.' },
];

export default function CouplePage() {
  const { user } = useAuthStore();
  const { toast } = useToast();

  // All localStorage reads happen ONLY inside useEffect — never during SSR
  const [mounted, setMounted] = useState(false);
  const [referralLink, setReferralLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [partner, setPartner] = useState<PartnerData | null>(null);
  const [referredBy, setReferredBy] = useState<string | null>(null);
  const [partnerIncome, setPartnerIncome] = useState('');
  const [partnerExpenses, setPartnerExpenses] = useState('');
  const [showManual, setShowManual] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Read all localStorage in one effect after mount
    const saved = localStorage.getItem('linkedPartner');
    if (saved) { try { setPartner(JSON.parse(saved)); } catch { /* ignore */ } }
    setReferredBy(localStorage.getItem('referredBy'));
  }, []);

  const generateLink = useCallback(() => {
    const referralId = `${user?.id || 'user'}_${Date.now()}`;
    localStorage.setItem('myReferralId', referralId);
    setReferralLink(`${window.location.origin}?ref=${referralId}`);
  }, [user?.id]);

  const copyLink = useCallback(async () => {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
    } catch {
      const el = document.createElement('textarea');
      el.value = referralLink;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    toast({ title: '✓ Link copied!', description: 'Share this link with your partner' });
    setTimeout(() => setCopied(false), 2000);
  }, [referralLink, toast]);

  const linkPartner = useCallback(() => {
    const ref = localStorage.getItem('referredBy');
    const partnerId = ref || `manual_${Date.now()}`;
    const data: PartnerData = {
      id: partnerId,
      linkedAt: new Date().toISOString(),
      income: partnerIncome ? Number(partnerIncome) : undefined,
      expenses: partnerExpenses ? Number(partnerExpenses) : undefined,
    };
    localStorage.setItem('linkedPartner', JSON.stringify(data));
    setPartner(data);
    setShowManual(false);
    toast({ title: '💑 Partner linked!', description: 'Joint financial planning is now active' });
  }, [partnerIncome, partnerExpenses, toast]);

  const unlinkPartner = useCallback(() => {
    localStorage.removeItem('linkedPartner');
    localStorage.removeItem('referredBy');
    setPartner(null);
    setReferralLink('');
    setReferredBy(null);
    toast({ title: 'Partner unlinked' });
  }, [toast]);

  const savePartnerDetails = useCallback(() => {
    if (!partner) return;
    const updated = { ...partner, income: Number(partnerIncome) || partner.income, expenses: Number(partnerExpenses) || partner.expenses };
    localStorage.setItem('linkedPartner', JSON.stringify(updated));
    setPartner(updated);
    toast({ title: 'Partner details updated' });
  }, [partner, partnerIncome, partnerExpenses, toast]);

  const myIncome = user?.monthlyIncome || 0;
  const myExpenses = user?.monthlyExpenses || 0;
  const pIncome = partner?.income || 0;
  const pExpenses = partner?.expenses || 0;
  const combinedIncome = myIncome + pIncome;
  const combinedExpenses = myExpenses + pExpenses;
  const combinedSavings = combinedIncome - combinedExpenses;
  const savingsRate = combinedIncome > 0 ? Math.round((combinedSavings / combinedIncome) * 100) : 0;

  // Render nothing until client-side mount to prevent hydration mismatch
  if (!mounted) return (
    <div className="space-y-6">
      <div className="h-8 w-64 rounded-xl bg-accent animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="h-48 rounded-2xl bg-card border border-border animate-pulse" />
        <div className="h-48 rounded-2xl bg-card border border-border animate-pulse" />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="w-6 h-6 text-pink-400" /> Couple Money Planner
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Joint financial planning for couples</p>
      </div>

      {referredBy && !partner && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center gap-3">
          <Heart className="w-5 h-5 text-green-400 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-green-400">Partner referral detected!</p>
            <p className="text-xs text-muted-foreground mt-0.5">Your partner shared a link with you. Complete linking below.</p>
          </div>
          <Button size="sm" onClick={() => setShowManual(true)} className="bg-green-500/20 border border-green-500/30 text-green-400 hover:bg-green-500/30">
            Link Now
          </Button>
        </motion.div>
      )}

      {!partner ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="w-12 h-12 rounded-xl bg-pink-500/10 flex items-center justify-center mb-4">
                <Link2 className="w-6 h-6 text-pink-400" />
              </div>
              <h3 className="font-semibold mb-1">Generate Partner Link</h3>
              <p className="text-muted-foreground text-sm mb-4">Create a unique link and share it with your partner</p>
              {!referralLink ? (
                <Button onClick={generateLink} className="w-full bg-gradient-to-r from-violet-600 to-cyan-600 border-0">
                  Generate Partner Link
                </Button>
              ) : (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <Input value={referralLink} readOnly className="text-xs bg-accent/50 cursor-pointer" onClick={(e) => (e.target as HTMLInputElement).select()} />
                    <Button onClick={copyLink} variant="outline" className="flex-shrink-0 px-3">
                      {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                  <Button onClick={copyLink} className="w-full bg-gradient-to-r from-violet-600 to-cyan-600 border-0">
                    {copied ? '✓ Copied!' : 'Copy Link'}
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">Share via WhatsApp or email</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center mb-4">
                <Users className="w-6 h-6 text-violet-400" />
              </div>
              <h3 className="font-semibold mb-1">Link Manually</h3>
              <p className="text-muted-foreground text-sm mb-4">Enter your partner&apos;s financial details to start joint planning</p>
              {!showManual ? (
                <Button onClick={() => setShowManual(true)} variant="outline" className="w-full">Enter Partner Details</Button>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Partner Monthly Income (₹)</label>
                    <Input type="number" value={partnerIncome} onChange={(e) => setPartnerIncome(e.target.value)} placeholder="80000" />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Partner Monthly Expenses (₹)</label>
                    <Input type="number" value={partnerExpenses} onChange={(e) => setPartnerExpenses(e.target.value)} placeholder="45000" />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setShowManual(false)} className="flex-1">Cancel</Button>
                    <Button onClick={linkPartner} className="flex-1 bg-gradient-to-r from-violet-600 to-cyan-600 border-0">Link Partner</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <>
          <Card className="border-pink-500/20 bg-pink-500/5">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-violet-500 flex items-center justify-center">
                  <Heart className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-medium text-sm">Partner Linked ✓</p>
                  <p className="text-xs text-muted-foreground">ID: <span className="text-pink-400 font-mono">{partner.id.substring(0, 24)}...</span></p>
                  <p className="text-xs text-muted-foreground">Since {new Date(partner.linkedAt).toLocaleDateString('en-IN')}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={unlinkPartner} className="text-xs border-red-500/20 text-red-400 hover:bg-red-500/10">Unlink</Button>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Combined Income', value: `₹${combinedIncome.toLocaleString('en-IN')}`, color: 'text-green-400' },
              { label: 'Combined Expenses', value: `₹${combinedExpenses.toLocaleString('en-IN')}`, color: 'text-red-400' },
              { label: 'Combined Savings', value: `₹${combinedSavings.toLocaleString('en-IN')}`, color: 'text-violet-400' },
              { label: 'Savings Rate', value: `${savingsRate}%`, color: savingsRate >= 25 ? 'text-green-400' : savingsRate >= 15 ? 'text-yellow-400' : 'text-red-400' },
            ].map((item, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
                <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{item.label}</p><p className={`text-xl font-bold mt-1 ${item.color}`}>{item.value}</p></CardContent></Card>
              </motion.div>
            ))}
          </div>

          {(myIncome > 0 || pIncome > 0) && (
            <Card>
              <CardHeader><CardTitle className="text-base">Income Breakdown</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {[{ label: `You — ₹${myIncome.toLocaleString('en-IN')}/mo`, value: myIncome, color: 'bg-violet-500' }, { label: `Partner — ₹${pIncome.toLocaleString('en-IN')}/mo`, value: pIncome, color: 'bg-pink-500' }].map((item, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="text-muted-foreground">{item.label}</span>
                      <span>{combinedIncome > 0 ? Math.round((item.value / combinedIncome) * 100) : 0}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-secondary overflow-hidden">
                      <div className={`h-full ${item.color} rounded-full`} style={{ width: `${combinedIncome > 0 ? (item.value / combinedIncome) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><TrendingUp className="w-4 h-4 text-violet-400" /> Joint Financial Planning Tips</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {JOINT_TIPS.map((tip, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-violet-500/5 border border-violet-500/10">
                    <span className="text-xl flex-shrink-0">{tip.icon}</span>
                    <div><p className="text-sm font-medium">{tip.title}</p><p className="text-xs text-muted-foreground mt-0.5">{tip.desc}</p></div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Update Partner Details</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-muted-foreground mb-1.5">Partner Monthly Income (₹)</label>
                  <Input type="number" value={partnerIncome || partner.income || ''} onChange={(e) => setPartnerIncome(e.target.value)} placeholder="80000" />
                </div>
                <div>
                  <label className="block text-sm text-muted-foreground mb-1.5">Partner Monthly Expenses (₹)</label>
                  <Input type="number" value={partnerExpenses || partner.expenses || ''} onChange={(e) => setPartnerExpenses(e.target.value)} placeholder="45000" />
                </div>
              </div>
              <Button onClick={savePartnerDetails} className="mt-4 bg-gradient-to-r from-violet-600 to-cyan-600 border-0">Save Changes</Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
