import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  authorId: {
    type: String,
    required: true,
    index: true,
  },
  questionId: {
    type: String,
    index: true,
  },
  answerId: {
    type: String,
    index: true,
  },
  content: {
    type: String,
    required: true,
  },
  parentId: {
    type: String,
    default: null,
    index: true,
  },
  upvotes: {
    type: [String],
    default: [],
  },
  downvotes: {
    type: [String],
    default: [],
  }
}, {
  timestamps: true,
});

export default mongoose.model('Comment', commentSchema);
