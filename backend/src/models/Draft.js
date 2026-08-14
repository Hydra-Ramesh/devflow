import mongoose from 'mongoose';

const draftSchema = new mongoose.Schema({
  authorId: { type: String, required: true }, // Supabase Auth User ID
  entityType: { type: String, enum: ['question', 'answer'], required: true },
  title: { type: String }, // For questions
  content: { type: String },
  tags: [String],
  questionId: { type: String } // Only if it's a draft answer to an existing question
}, { timestamps: true });

// A user should ideally only have one active draft per entity type / target at a time
draftSchema.index({ authorId: 1, entityType: 1, questionId: 1 }, { unique: true });

export const Draft = mongoose.model('Draft', draftSchema);
