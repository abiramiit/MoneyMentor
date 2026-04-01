import mongoose, { Document, Schema } from 'mongoose';

export type ExpenseCategory =
  | 'Food' | 'Travel' | 'Rent' | 'Bills' | 'Shopping'
  | 'Investments' | 'EMIs' | 'Insurance' | 'Healthcare'
  | 'Entertainment' | 'Education' | 'Other';

export interface IExpense extends Document {
  userId: mongoose.Types.ObjectId;
  amount: number;
  category: ExpenseCategory;
  description: string;
  date: Date;
  paymentMethod: 'cash' | 'upi' | 'card' | 'netbanking' | 'other';
  isRecurring: boolean;
  recurringFrequency?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  tags: string[];
  aiDetected: boolean;
}

const ExpenseSchema = new Schema<IExpense>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    category: { type: String, enum: ['Food','Travel','Rent','Bills','Shopping','Investments','EMIs','Insurance','Healthcare','Entertainment','Education','Other'], required: true },
    description: { type: String, required: true },
    date: { type: Date, default: Date.now },
    paymentMethod: { type: String, enum: ['cash','upi','card','netbanking','other'], default: 'upi' },
    isRecurring: { type: Boolean, default: false },
    recurringFrequency: { type: String, enum: ['daily','weekly','monthly','yearly'] },
    tags: [String],
    aiDetected: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Compound indexes for fast queries
ExpenseSchema.index({ userId: 1, date: -1 });
ExpenseSchema.index({ userId: 1, category: 1, date: -1 });
ExpenseSchema.index({ userId: 1, date: -1, amount: -1 });

export default mongoose.model<IExpense>('Expense', ExpenseSchema);
