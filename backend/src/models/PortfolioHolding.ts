import mongoose, { Document, Schema } from 'mongoose';

export interface IPortfolioHolding extends Document {
  userId: mongoose.Types.ObjectId;
  fundName: string;
  isin: string;
  folioNumber: string;
  units: number;
  avgNav: number;
  currentNav: number;
  investedAmount: number;
  currentValue: number;
  xirr: number;
  category: string;
  subCategory: string;
  amc: string;
  expenseRatio: number;
  benchmark: string;
  overlap: { fundName: string; overlapPercent: number }[];
  source: 'cams' | 'kfintech' | 'manual';
}

const PortfolioHoldingSchema = new Schema<IPortfolioHolding>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fundName: { type: String, required: true },
    isin: String,
    folioNumber: String,
    units: { type: Number, required: true },
    avgNav: { type: Number, required: true },
    currentNav: { type: Number, required: true },
    investedAmount: { type: Number, required: true },
    currentValue: { type: Number, required: true },
    xirr: { type: Number, default: 0 },
    category: String,
    subCategory: String,
    amc: String,
    expenseRatio: { type: Number, default: 0 },
    benchmark: String,
    overlap: [{ fundName: String, overlapPercent: Number }],
    source: { type: String, enum: ['cams', 'kfintech', 'manual'], default: 'manual' },
  },
  { timestamps: true }
);

export default mongoose.model<IPortfolioHolding>('PortfolioHolding', PortfolioHoldingSchema);
