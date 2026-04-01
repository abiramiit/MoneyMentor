import mongoose, { Document, Schema } from 'mongoose';

export interface IInvestment extends Document {
  userId: mongoose.Types.ObjectId;
  type: 'mutual_fund'|'stocks'|'fd'|'ppf'|'nps'|'gold'|'real_estate'|'crypto'|'bonds'|'other';
  name: string;
  amount: number;
  currentValue: number;
  purchaseDate: Date;
  units?: number;
  nav?: number;
  folioNumber?: string;
  isin?: string;
  xirr?: number;
  category: 'equity'|'debt'|'hybrid'|'gold'|'real_estate'|'other';
  isActive: boolean;
}

const InvestmentSchema = new Schema<IInvestment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['mutual_fund','stocks','fd','ppf','nps','gold','real_estate','crypto','bonds','other'], required: true },
    name: { type: String, required: true },
    amount: { type: Number, required: true },
    currentValue: { type: Number, required: true },
    purchaseDate: { type: Date, required: true },
    units: Number, nav: Number, folioNumber: String, isin: String, xirr: Number,
    category: { type: String, enum: ['equity','debt','hybrid','gold','real_estate','other'], required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

InvestmentSchema.index({ userId: 1, isActive: 1 });
InvestmentSchema.index({ userId: 1, category: 1 });

export default mongoose.model<IInvestment>('Investment', InvestmentSchema);
