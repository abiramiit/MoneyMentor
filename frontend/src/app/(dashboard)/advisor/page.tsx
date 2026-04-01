'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Send, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import api from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

const LIFE_EVENTS = [
  { value: 'salary_hike', label: '💰 Salary Hike', fields: [{ key: 'newSalary', label: 'New Monthly Salary (₹)', type: 'number' }, { key: 'hikePercent', label: 'Hike %', type: 'number' }] },
  { value: 'bonus', label: '🎉 Bonus Received', fields: [{ key: 'bonusAmount', label: 'Bonus Amount (₹)', type: 'number' }] },
  { value: 'marriage', label: '💍 Marriage', fields: [{ key: 'partnerIncome', label: 'Partner Monthly Income (₹)', type: 'number' }, { key: 'weddingBudget', label: 'Wedding Budget (₹)', type: 'number' }] },
  { value: 'child_birth', label: '👶 Child Birth', fields: [{ key: 'childAge', label: 'Child Age (months)', type: 'number' }] },
  { value: 'job_loss', label: '😟 Job Loss', fields: [{ key: 'monthsOfRunway', label: 'Months of Savings', type: 'number' }] },
  { value: 'inheritance', label: '🏦 Inheritance', fields: [{ key: 'inheritanceAmount', label: 'Inheritance Amount (₹)', type: 'number' }] },
  { value: 'home_purchase', label: '🏠 Home Purchase', fields: [{ key: 'propertyValue', label: 'Property Value (₹)', type: 'number' }, { key: 'loanAmount', label: 'Loan Amount (₹)', type: 'number' }] },
];

export default function AdvisorPage() {
  const { toast } = useToast();
  const [selectedEvent, setSelectedEvent] = useState(LIFE_EVENTS[0]);
  const [details, setDetails] = useState<Record<string, string>>({});
  const [advice, setAdvice] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGetAdvice = async () => {
    setLoading(true);
    try {
      const { data } = await api.post('/advisor/life-event', {
        event: selectedEvent.value,
        details: Object.fromEntries(Object.entries(details).map(([k, v]) => [k, Number(v)])),
      });
      setAdvice(data.advice);
    } catch {
      toast({ title: 'Failed to get advice' } as Parameters<typeof toast>[0]);
    } finally {
      setLoading(false);
    }
  };

  const handleEventChange = (value: string) => {
    const event = LIFE_EVENTS.find((e) => e.value === value) || LIFE_EVENTS[0];
    setSelectedEvent(event);
    setDetails({});
    setAdvice('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Heart className="w-6 h-6 text-pink-400" /> Life Event Financial Advisor</h1>
        <p className="text-muted-foreground text-sm mt-1">Get personalized financial advice for major life events</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Event Selector */}
        <Card>
          <CardHeader><CardTitle className="text-base">Select Life Event</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {LIFE_EVENTS.map((event) => (
                <button key={event.value} onClick={() => handleEventChange(event.value)}
                  className={`p-3 rounded-xl border text-left text-sm transition-all ${selectedEvent.value === event.value ? 'border-violet-500 bg-violet-500/10 text-violet-400' : 'border-border bg-accent/30 hover:border-violet-500/30'}`}>
                  {event.label}
                </button>
              ))}
            </div>

            <div className="border-t border-border pt-4 space-y-3">
              <p className="text-sm font-medium">Event Details</p>
              {selectedEvent.fields.map((field) => (
                <div key={field.key}>
                  <label className="block text-xs text-muted-foreground mb-1.5">{field.label}</label>
                  <Input
                    type={field.type}
                    value={details[field.key] || ''}
                    onChange={(e) => setDetails({ ...details, [field.key]: e.target.value })}
                    placeholder="Enter amount..."
                  />
                </div>
              ))}
            </div>

            <Button onClick={handleGetAdvice} disabled={loading} className="w-full bg-gradient-to-r from-violet-600 to-cyan-600 border-0">
              {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</> : <><Send className="w-4 h-4 mr-2" /> Get AI Advice</>}
            </Button>
          </CardContent>
        </Card>

        {/* Advice Output */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Heart className="w-4 h-4 text-pink-400" />
              Financial Advice for: {selectedEvent.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => <div key={i} className="h-8 rounded-lg bg-accent shimmer" />)}
              </div>
            ) : advice ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                {advice}
              </motion.div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Heart className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>Select a life event and fill in the details to get personalized financial advice</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
