'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Settings, User, Save, Shield } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import api from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/use-toast';

const profileSchema = z.object({
  name: z.string().min(2),
  age: z.number().min(18).max(100),
  city: z.string().min(1),
  occupation: z.string().min(1),
  dependents: z.number().min(0),
  monthlyIncome: z.number().min(0),
  monthlyExpenses: z.number().min(0),
  riskProfile: z.enum(['conservative', 'moderate', 'aggressive']),
});

type ProfileData = z.infer<typeof profileSchema>;

export default function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<ProfileData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      age: user?.age || 25,
      city: user?.city || '',
      occupation: user?.occupation || '',
      dependents: user?.dependents || 0,
      monthlyIncome: user?.monthlyIncome || 0,
      monthlyExpenses: user?.monthlyExpenses || 0,
      riskProfile: (user?.riskProfile as 'conservative' | 'moderate' | 'aggressive') || 'moderate',
    },
  });

  const onSubmit = async (data: ProfileData) => {
    setSaving(true);
    try {
      const { data: res } = await api.put('/auth/profile', data);
      updateUser(res.user);
      toast({ title: 'Profile updated!' });
    } catch {
      toast({ title: 'Update failed' } as Parameters<typeof toast>[0]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Settings className="w-6 h-6" /> Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage your profile and preferences</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile"><User className="w-4 h-4 mr-2" />Profile</TabsTrigger>
          <TabsTrigger value="security"><Shield className="w-4 h-4 mr-2" />Security</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader><CardTitle className="text-base">Personal Information</CardTitle></CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="mb-1.5 block">Full Name</Label>
                      <Input {...register('name')} />
                      {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name.message}</p>}
                    </div>
                    <div>
                      <Label className="mb-1.5 block">Age</Label>
                      <Input type="number" {...register('age', { valueAsNumber: true })} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="mb-1.5 block">City</Label>
                      <Input {...register('city')} placeholder="Mumbai" />
                    </div>
                    <div>
                      <Label className="mb-1.5 block">Occupation</Label>
                      <Input {...register('occupation')} placeholder="Software Engineer" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="mb-1.5 block">Monthly Income (₹)</Label>
                      <Input type="number" {...register('monthlyIncome', { valueAsNumber: true })} />
                    </div>
                    <div>
                      <Label className="mb-1.5 block">Monthly Expenses (₹)</Label>
                      <Input type="number" {...register('monthlyExpenses', { valueAsNumber: true })} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="mb-1.5 block">Dependents</Label>
                      <Input type="number" {...register('dependents', { valueAsNumber: true })} />
                    </div>
                    <div>
                      <Label className="mb-1.5 block">Risk Profile</Label>
                      <Select {...register('riskProfile')}>
                        <option value="conservative">Conservative</option>
                        <option value="moderate">Moderate</option>
                        <option value="aggressive">Aggressive</option>
                      </Select>
                    </div>
                  </div>
                  <Button type="submit" disabled={saving} className="bg-gradient-to-r from-violet-600 to-cyan-600 border-0">
                    <Save className="w-4 h-4 mr-2" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardHeader><CardTitle className="text-base">Security Settings</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-xl bg-accent/30 border border-border">
                <p className="font-medium text-sm">Email</p>
                <p className="text-muted-foreground text-sm mt-1">{user?.email}</p>
              </div>
              <div className="p-4 rounded-xl bg-green-500/5 border border-green-500/20">
                <p className="text-green-400 text-sm font-medium">✓ Account Secured</p>
                <p className="text-muted-foreground text-xs mt-1">Your financial data is encrypted and secure</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
