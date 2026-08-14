import mongoose from 'mongoose';

const articleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  authorId: {
    type: String,
    required: true,
    index: true,
  },
  isAiGenerated: {
    type: Boolean,
    default: false,
  },
  companySource: {
    type: String,
  },
  status: {
    type: String,
    enum: ['PENDING', 'PUBLISHED', 'REJECTED'],
    default: 'PENDING',
    index: true,
  },
  viewCount: {
    type: Number,
    default: 0,
  },
  tags: {
    type: [String],
    default: [],
    index: true
  },
  upvotes: {
    type: Number,
    default: 0
  },
  downvotes: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
});

export default mongoose.model('Article', articleSchema);
