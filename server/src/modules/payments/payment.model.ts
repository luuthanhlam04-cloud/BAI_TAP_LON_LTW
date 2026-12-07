import mongoose, { Document, Model, Schema } from 'mongoose';
import { PaymentMethod } from './payment.type';

export interface IPayment extends Document {
  _id: mongoose.Types.ObjectId;
  invoiceId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  amount: number;
  method: PaymentMethod;
  paidAt: Date;
  note?: string;
  recordedBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    invoiceId: {
      type: Schema.Types.ObjectId,
      ref: 'Invoice',
      required: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    method: {
      type: String,
      enum: ['CASH', 'BANK_TRANSFER', 'OTHER'],
      required: true,
    },
    paidAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    recordedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'payments',
  }
);

// Handbook V1.1.1 §11.7: Một Invoice chỉ có tối đa một Payment trong V1
paymentSchema.index({ invoiceId: 1 }, { unique: true });
paymentSchema.index({ ownerId: 1, paidAt: -1 });

export const PaymentModel: Model<IPayment> =
  (mongoose.models.Payment as Model<IPayment>) ||
  mongoose.model<IPayment>('Payment', paymentSchema);
