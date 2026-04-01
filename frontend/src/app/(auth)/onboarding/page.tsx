'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import api from '@/lib/api';
import { ChevronRight, ChevronLeft, IndianRupee } from 'lucide-react';

const steps = ['Personal Info', 'Income & Expenses', 'Risk Profile', 'Goals'];

const riskOptions = [
  { value: 'conservative', label: 'Conservative', desc: 'Prefer safety over returns. FDs, bonds, PPF.' },
  { value: 'moderate', label: 'Moderate', desc: 'Balance of growth and safety. Mix of equity and debt.' },
  { value: 'aggressive', label: 'Aggressive', desc: 'Maximize returns. Mostly equity, high risk tolerance.' },
];

const goalOptions = ['Retirement', 'Buy a House', 'Child Education', 'Emergency Fund', 'Travel', 'Car', 'Wedding', 'FIRE'];

export default function OnboardingPage() {
  const router = useRouter();
  const { updateUser } = useAuthStore();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({
    age: '', city: '', occupation: '', dependents: '0',
    monthlyIncome: '', monthlyExpenses: '',
    riskProfile: 'moderate',
    financialGoals: [] as string[],
  });

  const update = (key: string, value: string | string[]) => setData((prev) => ({ ...prev, [key]: value }));

  const toggleGoal = (goal: string) => {
    const goals = data.financialGoals.includes(goal)
      ? data.financialGoals.filter((g) => g !== goal)
      : [...data.financialGoals, goal];
    update('financialGoals', goals);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const { data: res } = await api.post('/auth/onboarding', {
        age: Number(data.age),
        city: data.city,
        occupation: data.occupation,
        dependents: Number(data.dependents),
        monthlyIncome: Number(data.monthlyIncome),
        monthlyExpenses: Number(data.monthlyExpenses),
        riskProfile: data.riskProfile,
        financialGoals: data.financialGoals,
      });
      updateUser(res.user);
      router.push('/dashboard');
    } catch {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center px-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/4 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl" />
      </div>
      <div className="w-full max-w-lg relative">
        <div className="flex items-center gap-2 mb-8 justify-center">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center">
            <IndianRupee className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">AI Money Mentor</span>
        </div>

        {/* Progress */}
        <div className="flex gap-2 mb-8">
          {steps.map((s, i) => (
            <div key={i} className="flex-1">
              <div className={`h-1 rounded-full transition-all duration-300 ${i <= step ? 'bg-violet-500' : 'bg-white/10'}`} />
              <p className={`text-xs mt-1 text-center ${i === step ? 'text-violet-400' : 'text-muted-foreground'}`}>{s}</p>
            </div>
          ))}
        </div>

        <div className="p-8 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div key="step0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <h2 className="text-xl font-bold text-white mb-4">Tell us about yourself</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-muted-foreground mb-1.5">Age</label>
                    <input type="number" value={data.age} onChange={(e) => update('age', e.target.value)} placeholder="28" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-violet-500" />
                  </div>
                  <div>
                    <label className="block text-sm text-muted-foreground mb-1.5">Dependents</label>
                    <input type="number" value={data.dependents} onChange={(e) => update('dependents', e.target.value)} placeholder="0" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-violet-500" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-muted-foreground mb-1.5">City</label>
                  <input value={data.city} onChange={(e) => update('city', e.target.value)} placeholder="Mumbai" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-violet-500" />
                </div>
                <div>
                  <label className="block text-sm text-muted-foreground mb-1.5">Occupation</label>
                  <input value={data.occupation} onChange={(e) => update('occupation', e.target.value)} placeholder="Software Engineer" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-violet-500" />
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <h2 className="text-xl font-bold text-white mb-4">Your finances</h2>
                <div>
                  <label className="block text-sm text-muted-foreground mb-1.5">Monthly Income (₹)</label>
                  <input type="number" value={data.monthlyIncome} onChange={(e) => update('monthlyIncome', e.target.value)} placeholder="80000" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-violet-500" />
                </div>
                <div>
                  <label className="block text-sm text-muted-foreground mb-1.5">Monthly Expenses (₹)</label>
                  <input type="number" value={data.monthlyExpenses} onChange={(e) => update('monthlyExpenses', e.target.value)} placeholder="45000" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-violet-500" />
                </div>
                {data.monthlyIncome && data.monthlyExpenses && (
                  <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/20">
                    <p className="text-sm text-muted-foreground">Monthly Savings</p>
                    <p className="text-2xl font-bold text-violet-400">
                      ₹{(Number(data.monthlyIncome) - Number(data.monthlyExpenses)).toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {Math.round(((Number(data.monthlyIncome) - Number(data.monthlyExpenses)) / Number(data.monthlyIncome)) * 100)}% savings rate
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <h2 className="text-xl font-bold text-white mb-4">Your risk appetite</h2>
                {riskOptions.map((opt) => (
                  <button key={opt.value} onClick={() => update('riskProfile', opt.value)}
                    className={`w-full p-4 rounded-xl border text-left transition-all ${data.riskProfile === opt.value ? 'border-violet-500 bg-violet-500/10' : 'border-white/10 bg-white/5 hover:border-white/20'}`}>
                    <p className="font-medium text-white">{opt.label}</p>
                    <p className="text-sm text-muted-foreground mt-1">{opt.desc}</p>
                  </button>
                ))}
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-xl font-bold text-white mb-4">Your financial goals</h2>
                <p className="text-sm text-muted-foreground mb-4">Select all that apply</p>
                <div className="grid grid-cols-2 gap-3">
                  {goalOptions.map((goal) => (
                    <button key={goal} onClick={() => toggleGoal(goal)}
                      className={`p-3 rounded-xl border text-sm font-medium transition-all ${data.financialGoals.includes(goal) ? 'border-violet-500 bg-violet-500/10 text-violet-400' : 'border-white/10 bg-white/5 text-muted-foreground hover:border-white/20'}`}>
                      {goal}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-3 mt-8">
            {step > 0 && (
              <button onClick={() => setStep(step - 1)} className="flex items-center gap-2 px-6 py-3 rounded-xl border border-white/10 hover:bg-white/5 transition-colors">
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
            )}
            <button
              onClick={step < 3 ? () => setStep(step + 1) : handleSubmit}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {loading ? 'Setting up...' : step < 3 ? (<>Continue <ChevronRight className="w-4 h-4" /></>) : 'Launch Dashboard 🚀'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
