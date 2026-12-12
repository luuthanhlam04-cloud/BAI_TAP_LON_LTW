import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IContactRequest extends Document {
  _id: mongoose.Types.ObjectId;
  roomId: mongoose.Types.ObjectId;
  propertyId: mongoose.Types.ObjectId;
  name: string;
  phone: string;
  email?: string;
  message: string;
  createdAt: Date;
  updatedAt: Date;
}

const contactRequestSchema = new Schema<IContactRequest>(
  {
    roomId: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true, collection: 'contact_requests' }
);

contactRequestSchema.index({ propertyId: 1, createdAt: -1 });

export const ContactRequestModel: Model<IContactRequest> =
  (mongoose.models.ContactRequest as Model<IContactRequest>) ||
  mongoose.model<IContactRequest>('ContactRequest', contactRequestSchema);
