import mongoose from 'mongoose';

const planItemSchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const dailyPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    items: {
      type: [planItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

// Enforce one plan document per user per calendar date
dailyPlanSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

export const DailyPlan = mongoose.model('DailyPlan', dailyPlanSchema);
