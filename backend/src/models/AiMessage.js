import mongoose from 'mongoose';

const aiMessageSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    index: true,
  },
  role: {
    type: String,
    enum: ['user', 'ai', 'model'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  }
}, {
  timestamps: true,
});

export default mongoose.model('AiMessage', aiMessageSchema);
