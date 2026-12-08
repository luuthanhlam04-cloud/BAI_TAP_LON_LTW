import mongoose, { Document, Model, Schema } from 'mongoose';

export type RoomStatus = 'AVAILABLE' | 'OCCUPIED';

export interface IRoom extends Document {
  _id: mongoose.Types.ObjectId;
  propertyId: mongoose.Types.ObjectId;
  name: string;
  area: number;
  rentPrice: number;
  electricityUnitPrice: number;
  waterUnitPrice: number;
  serviceFee: number;
  description?: string;
  images: string[];
  status: RoomStatus;
  createdAt: Date;
  updatedAt: Date;
}

const roomSchema = new Schema<IRoom>(
  {
    propertyId: {
      type: Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    area: {
      type: Number,
      required: true,
      validate: {
        validator: (value: number) => Number.isFinite(value) && value > 0,
        message: 'Room area must be greater than 0',
      },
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
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    images: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['AVAILABLE', 'OCCUPIED'],
      default: 'AVAILABLE',
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'rooms',
  }
);

roomSchema.index({ propertyId: 1 });
roomSchema.index({ status: 1, rentPrice: 1 });
roomSchema.index(
  { propertyId: 1, name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

export const RoomModel: Model<IRoom> =
  (mongoose.models.Room as Model<IRoom>) || mongoose.model<IRoom>('Room', roomSchema);
