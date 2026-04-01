'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { LayoutDashboard, Receipt, TrendingUp, Flame, FileText, PieChart, MessageCircle, Users, Settings, IndianRupee, ChevronLeft, ChevronRight, Heart, Shield } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/expenses', icon: Receipt, label: 'Expenses' },
  { href: '/investments', icon: TrendingUp, label: 'Investments' },
  { href: '/fire', icon: Flame, label: 'FIRE Planner' },
  { href: '/score', icon: Shield, label: 'Health Score' },
  { href: '/tax', icon: FileText, label: 'Tax Wizard' },
  { href: '/portfolio', icon: PieChart, label: 'Portfolio X-Ray' },
  { href: '/chat', icon: MessageCircle, label: 'AI Chat' },
  { href: '/advisor', icon: Heart, label: 'Life Advisor' },
  { href: '/couple', icon: Users, label: 'Couple Planner' },
  { href: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, toggleSidebar } = useUIStore();

  return (
    <motion.aside
      animate={{ width: sidebarOpen ? 240 : 72 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      className="relative flex flex-col bg-card border-r border-border h-full overflow-hidden"
    >
      <div className="flex items-center gap-3 p-4 border-b border-border h-16">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center flex-shrink-0">
          <IndianRupee className="w-4 h-4 text-white" />
        </div>
        {sidebarOpen && (
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-bold text-sm bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent whitespace-nowrap">
            AI Money Mentor
          </motion.span>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group',
                active ? 'bg-violet-500/15 text-violet-400' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              )}>
              <item.icon className={cn('w-5 h-5 flex-shrink-0', active && 'text-violet-400')} />
              {sidebarOpen && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm font-medium whitespace-nowrap">
                  {item.label}
                </motion.span>
              )}
              {active && sidebarOpen && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-violet-400" />}
            </Link>
          );
        })}
      </nav>

      <button onClick={toggleSidebar} className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center hover:bg-accent transition-colors z-10">
        {sidebarOpen ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
      </button>
    </motion.aside>
  );
}
