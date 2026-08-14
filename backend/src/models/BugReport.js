import mongoose from 'mongoose';

const bugReportSchema = new mongoose.Schema({
  reporterId: {
    type: String,
    required: true,
    index: true,
  },
  description: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['OPEN', 'RESOLVED'],
    default: 'OPEN',
    index: true,
  },
  adminReply: {
    type: String,
  },
  resolvedBy: {
    type: String,
  },
  resolvedAt: {
    type: Date,
  }
}, {
  timestamps: true,
});

export default mongoose.model('BugReport', bugReportSchema);
