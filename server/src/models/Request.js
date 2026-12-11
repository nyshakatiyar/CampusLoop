import mongoose from 'mongoose';

export const REQUEST_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'CANCELLED',
  'COMPLETED',
];

const requestSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
    },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    requestedFrom: Date,
    requestedUntil: Date,
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: 'PENDING',
      required: true,
    },
    activeRequestKey: {
      type: String,
      select: false,
    },
  },
  { timestamps: true },
);

requestSchema.index(
  { activeRequestKey: 1 },
  { unique: true, sparse: true, name: 'unique_active_request' },
);
requestSchema.index({ owner: 1, status: 1, createdAt: -1 });
requestSchema.index({ requester: 1, status: 1, createdAt: -1 });
requestSchema.index({ listing: 1, status: 1 });

const Request = mongoose.model('Request', requestSchema);

export default Request;
