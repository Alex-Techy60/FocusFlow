import mongoose from 'mongoose';
import { VALID_DAYS } from '../utils/validation.js';

const timeSlotSchema = new mongoose.Schema(
  {
    start: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/ },
    end: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/ },
  },
  { _id: false }
);

const sessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    color: {
      type: String,
      default: '#2563eb',
    },
    days: {
      type: [String],
      enum: VALID_DAYS,
      required: true,
    },
    timeSlots: {
      type: [timeSlotSchema],
      required: true,
    },
  },
  { timestamps: true }
);

sessionSchema.index({ userId: 1, createdAt: -1 });

sessionSchema.methods.toClient = function () {
  return {
    id: String(this._id),
    label: this.label,
    description: this.description,
    color: this.color,
    days: this.days,
    timeSlots: this.timeSlots,
  };
};

export const Session = mongoose.model('Session', sessionSchema);
