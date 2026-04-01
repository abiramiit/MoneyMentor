import mongoose, { Document, Schema } from 'mongoose';

export interface IFinancialScore extends Document {
  userId: mongoose.Types.ObjectId;
  overallScore: number;
  emergencyFundScore: number;
  insuranceScore: number;
  debtHealthScore: number;
  investmentDiversificationScore: number;
  taxEfficiencyScore: number;
  retirementReadinessScore: number;
  suggestions: string[];
  calculatedAt: Date;
}

const FinancialScoreSchema = new Schema<IFinancialScore>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    overallScore: { type: Number, default: 0 },
    emergencyFundScore: { type: Number, default: 0 },
    insuranceScore: { type: Number, default: 0 },
    debtHealthScore: { type: Number, default: 0 },
    investmentDiversificationScore: { type: Number, default: 0 },
    taxEfficiencyScore: { type: Number, default: 0 },
    retirementReadinessScore: { type: Number, default: 0 },
    suggestions: [String],
    calculatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model<IFinancialScore>('FinancialScore', FinancialScoreSchema);
