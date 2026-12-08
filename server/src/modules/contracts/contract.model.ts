import mongoose, { Document, Model, Schema } from 'mongoose';
import { ContractStatus } from './contract.type';

export interface IContract extends Document {
  _id: mongoose.Types.ObjectId;
  roomId: mongoose.Types.ObjectId;
  tenantId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  startDate: Date;
  expectedEndDate?: Date;
  actualEndDate?: Date;
  rentPrice: number;
  electricityUnitPrice: number;
  waterUnitPrice: number;
  serviceFee: number;
  depositAmount: number;
  status: ContractStatus;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}

const contractSchema = new Schema<IContract>(
  {
    roomId: {
      type: Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    expectedEndDate: {
      type: Date,
    },
    actualEndDate: {
      type: Date,
    },
    rentPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    electricityUnitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    waterUnitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    serviceFee: {
      type: Number,
      required: true,
      min: 0,
    },
    depositAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'ENDED'],
      default: 'ACTIVE',
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
    collection: 'contracts',
  }
);

// Handbook V1.1.1 §11.4: Index quan trọng
contractSchema.index({ roomId: 1, status: 1 });
contractSchema.index({ tenantId: 1, status: 1 });
contractSchema.index({ ownerId: 1, status: 1, createdAt: -1 });

// Partial unique index: một Room chỉ có tối đa một Contract ACTIVE tại một thời điểm
contractSchema.index(
  { roomId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'ACTIVE' },
  }
);

export const ContractModel: Model<IContract> =
  (mongoose.models.Contract as Model<IContract>) ||
  mongoose.model<IContract>('Contract', contractSchema);
