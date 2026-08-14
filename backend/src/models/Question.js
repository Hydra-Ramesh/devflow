import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  tags: {
    type: [String],
    default: [],
  },
  authorId: {
    type: String,
    required: true,
    index: true,
  },
  viewCount: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

questionSchema.index({ title: 'text', content: 'text' });
questionSchema.index({ createdAt: -1, tags: 1 });

export default mongoose.model('Question', questionSchema);
