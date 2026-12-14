import mongoose from 'mongoose';
import { VALID_CATEGORIES, VALID_PRIORITIES } from '../utils/validation.js';

const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    category: {
      type: String,
      enum: VALID_CATEGORIES,
      default: 'General',
    },
    priority: {
      type: String,
      enum: VALID_PRIORITIES,
      default: 'Medium',
    },
    createdDateKey: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

taskSchema.index({ userId: 1, createdAt: -1 });
taskSchema.index({ userId: 1, category: 1 });

taskSchema.methods.toClient = function () {
  return {
    id: String(this._id),
    title: this.title,
    description: this.description,
    category: this.category,
    priority: this.priority,
    createdAt: this.createdDateKey || this.createdAt.toISOString().slice(0, 10),
  };
};

export const Task = mongoose.model('Task', taskSchema);
