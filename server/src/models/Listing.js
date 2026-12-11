import mongoose from 'mongoose';

export const LISTING_CATEGORIES = [
  'TEXTBOOKS',
  'ELECTRONICS',
  'CALCULATORS',
  'LAB_EQUIPMENT',
  'BICYCLES',
  'FURNITURE',
  'STATIONERY',
  'OTHER',
];

export const LISTING_CONDITIONS = ['NEW', 'LIKE_NEW', 'GOOD', 'FAIR'];
export const LISTING_TYPES = ['SELL', 'BORROW', 'DONATE'];
export const LISTING_STATUSES = ['ACTIVE', 'RESERVED', 'UNAVAILABLE'];

const listingSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1000,
    },
    category: {
      type: String,
      required: true,
      enum: LISTING_CATEGORIES,
      index: true,
    },
    condition: {
      type: String,
      required: true,
      enum: LISTING_CONDITIONS,
    },
    type: {
      type: String,
      required: true,
      enum: LISTING_TYPES,
      index: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    campus: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      validate: {
        validator(value) {
          if (!value) return true;
          try {
            const url = new URL(value);
            return url.protocol === 'http:' || url.protocol === 'https:';
          } catch {
            return false;
          }
        },
        message: 'Image URL must use HTTP or HTTPS.',
      },
    },
    availableUntil: {
      type: Date,
      validate: {
        validator(value) {
          return !value || value.getTime() > Date.now();
        },
        message: 'Availability date must be in the future.',
      },
    },
    status: {
      type: String,
      enum: LISTING_STATUSES,
      default: 'ACTIVE',
      index: true,
    },
    requestSequence: {
      type: Number,
      default: 0,
      select: false,
    },
  },
  { timestamps: true },
);

listingSchema.pre('validate', function validateListingRules() {
  if (!Number.isFinite(this.price)) {
    this.invalidate('price', 'Price must be a finite number.');
  }

  if (this.type === 'SELL' && !(this.price > 0)) {
    this.invalidate('price', 'SELL listings must have a positive price.');
  } else if ((this.type === 'BORROW' || this.type === 'DONATE') && this.price !== 0) {
    this.invalidate('price', 'BORROW and DONATE listings must have a zero price.');
  }

  if (this.type !== 'BORROW' && this.availableUntil != null) {
    this.invalidate('availableUntil', 'Only BORROW listings can have an availability date.');
  }

});

listingSchema.index({ title: 'text', description: 'text' });

const Listing = mongoose.model('Listing', listingSchema);

export default Listing;
