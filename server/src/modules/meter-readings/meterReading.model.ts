import mongoose, { Document, Model, Schema } from 'mongoose';

export type MeterReadingType = 'BASELINE' | 'MONTHLY';

export interface IMeterReading extends Document {
  _id: mongoose.Types.ObjectId;
  roomId: mongoose.Types.ObjectId;
  contractId: mongoose.Types.ObjectId;
  readingType: MeterReadingType;
  period: string;
  electricityPrevious: number;
  electricityCurrent: number;
  waterPrevious: number;
  waterCurrent: number;
  recordedBy: mongoose.Types.ObjectId;
  recordedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const meterReadingSchema = new Schema<IMeterReading>(
  {
    roomId: {
      type: Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    contractId: {
      type: Schema.Types.ObjectId,
      ref: 'Contract',
      required: true,
    },
    readingType: {
      type: String,
      enum: ['BASELINE', 'MONTHLY'],
      required: true,
    },
    period: {
      type: String,
      required: true,
      trim: true,
    },
    electricityPrevious: {
      type: Number,
      required: true,
      min: 0,
    },
    electricityCurrent: {
      type: Number,
      required: true,
      min: 0,
    },
    waterPrevious: {
      type: Number,
      required: true,
      min: 0,
    },
    waterCurrent: {
      type: Number,
      required: true,
      min: 0,
    },
    recordedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recordedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: 'meterreadings',
  }
);

// Handbook V1.1.1 §11.5 & §58: Unique compound index { contractId: 1, period: 1 }
meterReadingSchema.index({ contractId: 1, period: 1 }, { unique: true });
meterReadingSchema.index({ roomId: 1, recordedAt: -1 });

export const MeterReadingModel: Model<IMeterReading> =
  (mongoose.models.MeterReading as Model<IMeterReading>) ||
  mongoose.model<IMeterReading>('MeterReading', meterReadingSchema);
