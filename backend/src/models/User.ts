import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  email: string;
  password?: string;
  name: string;
  avatar?: string;
  googleId?: string;
  isEmailVerified: boolean;
  onboardingCompleted: boolean;
  riskProfile: 'conservative' | 'moderate' | 'aggressive';
  monthlyIncome: number;
  monthlyExpenses: number;
  age: number;
  city: string;
  occupation: string;
  dependents: number;
  partnerId?: mongoose.Types.ObjectId;
  financialGoals: string[];
  createdAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, select: false },
    name: { type: String, required: true },
    avatar: String,
    googleId: { type: String, sparse: true },
    isEmailVerified: { type: Boolean, default: false },
    onboardingCompleted: { type: Boolean, default: false },
    riskProfile: { type: String, enum: ['conservative', 'moderate', 'aggressive'], default: 'moderate' },
    monthlyIncome: { type: Number, default: 0 },
    monthlyExpenses: { type: Number, default: 0 },
    age: { type: Number, default: 25 },
    city: { type: String, default: '' },
    occupation: { type: String, default: '' },
    dependents: { type: Number, default: 0 },
    partnerId: { type: Schema.Types.ObjectId, ref: 'User' },
    financialGoals: [String],
  },
  { timestamps: true }
);

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model<IUser>('User', UserSchema);
