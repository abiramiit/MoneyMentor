import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import { Toaster } from '@/components/ui/toaster';
import ReferralDetector from '@/components/layout/ReferralDetector';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'AI Money Mentor – Indian Finance Tracker',
  description: 'AI-powered personal finance mentor for Indian users. Track expenses, plan investments, save taxes, and achieve FIRE.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className} suppressHydrationWarning>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
          <ReferralDetector />
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
