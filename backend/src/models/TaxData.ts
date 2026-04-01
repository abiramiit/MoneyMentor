import mongoose, { Document, Schema } from 'mongoose';

export interface ITaxData extends Document {
  userId: mongoose.Types.ObjectId;
  financialYear: string;
  grossSalary: number;
  basicSalary: number;
  hra: number;
  lta: number;
  specialAllowance: number;
  otherAllowances: number;
  deductions: {
    section80C: number;
    section80D: number;
    section80CCD: number;
    homeLoanInterest: number;
    hraExemption: number;
    ltaExemption: number;
    nps: number;
    elss: number;
    ppf: number;
    lifeInsurance: number;
    other: number;
  };
  taxOldRegime: number;
  taxNewRegime: number;
  recommendedRegime: 'old' | 'new';
  taxSavingPotential: number;
  form16Uploaded: boolean;
  aiAnalysis: string;
}

const TaxDataSchema = new Schema<ITaxData>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    financialYear: { type: String, required: true },
    grossSalary: { type: Number, default: 0 },
    basicSalary: { type: Number, default: 0 },
    hra: { type: Number, default: 0 },
    lta: { type: Number, default: 0 },
    specialAllowance: { type: Number, default: 0 },
    otherAllowances: { type: Number, default: 0 },
    deductions: {
      section80C: { type: Number, default: 0 },
      section80D: { type: Number, default: 0 },
      section80CCD: { type: Number, default: 0 },
      homeLoanInterest: { type: Number, default: 0 },
      hraExemption: { type: Number, default: 0 },
      ltaExemption: { type: Number, default: 0 },
      nps: { type: Number, default: 0 },
      elss: { type: Number, default: 0 },
      ppf: { type: Number, default: 0 },
      lifeInsurance: { type: Number, default: 0 },
      other: { type: Number, default: 0 },
    },
    taxOldRegime: { type: Number, default: 0 },
    taxNewRegime: { type: Number, default: 0 },
    recommendedRegime: { type: String, enum: ['old', 'new'] },
    taxSavingPotential: { type: Number, default: 0 },
    form16Uploaded: { type: Boolean, default: false },
    aiAnalysis: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model<ITaxData>('TaxData', TaxDataSchema);
