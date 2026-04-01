'use client';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, Brain, TrendingUp, Shield, Target, Zap, BarChart3, MessageCircle, IndianRupee } from 'lucide-react';

const features = [
  { icon: Brain, title: 'AI Finance Mentor', desc: 'WhatsApp-style AI that understands your finances and gives personalized advice' },
  { icon: TrendingUp, title: 'FIRE Path Planner', desc: 'Month-by-month roadmap to financial independence with SIP recommendations' },
  { icon: Shield, title: 'Tax Wizard', desc: 'Old vs New regime comparison, 80C/80D optimization, Form 16 analysis' },
  { icon: Target, title: 'Money Health Score', desc: 'AI-generated wellness score across 6 financial dimensions' },
  { icon: BarChart3, title: 'Portfolio X-Ray', desc: 'Upload CAMS/KFintech statements for XIRR, overlap & rebalancing analysis' },
  { icon: MessageCircle, title: 'Life Event Advisor', desc: 'Get instant financial advice for salary hike, marriage, job loss & more' },
];

const stats = [
  { value: '₹2.4Cr', label: 'Avg Corpus Planned' },
  { value: '18%', label: 'Avg Tax Saved' },
  { value: '94', label: 'Avg Health Score' },
  { value: '10K+', label: 'Users Guided' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white overflow-hidden">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 glass-dark border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center">
              <IndianRupee className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg gradient-text">AI Money Mentor</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm text-muted-foreground hover:text-white transition-colors">Login</Link>
            <Link href="/register" className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium transition-colors">
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6 relative">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl" />
          <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-cyan-600/15 rounded-full blur-3xl" />
        </div>
        <div className="max-w-4xl mx-auto text-center relative">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 text-sm mb-6">
              <Zap className="w-3 h-3" />
              AI-Powered Indian Finance Mentor
            </div>
            <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
              Your Money,{' '}
              <span className="gradient-text">Smarter</span>
              <br />Every Day
            </h1>
            <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
              Track expenses, plan investments, save taxes, and achieve FIRE with an AI mentor that understands Indian finance.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/register" className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 font-semibold text-lg hover:opacity-90 transition-opacity">
                Start Free <ArrowRight className="w-5 h-5" />
              </Link>
              <Link href="/login" className="inline-flex items-center gap-2 px-8 py-4 rounded-xl border border-white/10 font-semibold text-lg hover:bg-white/5 transition-colors">
                View Demo
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 px-6 border-y border-white/5">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="text-center">
              <div className="text-3xl font-bold gradient-text">{stat.value}</div>
              <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Everything you need to <span className="gradient-text">master money</span></h2>
            <p className="text-muted-foreground text-lg">Built specifically for Indian financial ecosystem</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-violet-500/30 hover:bg-violet-500/5 transition-all duration-300 card-hover"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500/20 to-cyan-500/20 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-violet-400" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <div className="p-12 rounded-3xl bg-gradient-to-br from-violet-600/20 to-cyan-600/20 border border-violet-500/20">
            <h2 className="text-4xl font-bold mb-4">Ready to achieve <span className="gradient-text">FIRE</span>?</h2>
            <p className="text-muted-foreground mb-8">Join thousands of Indians building wealth with AI guidance</p>
            <Link href="/register" className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 font-semibold text-lg hover:opacity-90 transition-opacity">
              Start Your Journey <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="py-8 px-6 border-t border-white/5 text-center text-muted-foreground text-sm">
        © 2024 AI Money Mentor. Built for India 🇮🇳
      </footer>
    </div>
  );
}
