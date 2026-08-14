import Comment from '../models/Comment.js';
import { prisma } from '../config/prisma.js';

class CommentRepository {
  async createComment(data) {
    const comment = new Comment(data);
    await comment.save();
    const obj = comment.toObject();
    obj.id = obj._id.toString();
    return obj;
  }

  async findCommentsByQuestionId(questionId) {
    const comments = await Comment.find({ questionId }).sort({ createdAt: 1 }).lean();
    return await this._populateAuthors(comments);
  }

  async findCommentsByAnswerId(answerId) {
    const comments = await Comment.find({ answerId }).sort({ createdAt: 1 }).lean();
    return await this._populateAuthors(comments);
  }

  async findCommentsByAnswerIds(answerIds) {
    const comments = await Comment.find({ answerId: { $in: answerIds } }).sort({ createdAt: 1 }).lean();
    const populated = await this._populateAuthors(comments);
    
    // Group comments by answerId
    return populated.reduce((acc, comment) => {
      if (!acc[comment.answerId]) acc[comment.answerId] = [];
      acc[comment.answerId].push(comment);
      return acc;
    }, {});
  }

  async _populateAuthors(comments) {
    const authorIds = [...new Set(comments.map(c => c.authorId))];
    const authors = await prisma.user.findMany({
      where: { id: { in: authorIds } },
      select: { id: true, fullName: true, avatarUrl: true }
    });
    
    const authorMap = authors.reduce((acc, user) => {
      acc[user.id] = user;
      return acc;
    }, {});

    return comments.map(c => ({
      ...c,
      id: c._id.toString(),
      author: authorMap[c.authorId] || null
    }));
  }

  async findCommentById(id) {
    const comment = await Comment.findById(id).lean();
    if (!comment) return null;
    
    comment.id = comment._id.toString();
    comment.author = await prisma.user.findUnique({
      where: { id: comment.authorId },
      select: { id: true, fullName: true, avatarUrl: true }
    });
    return comment;
  }

  async updateComment(id, data) {
    const comment = await Comment.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
    if (!comment) return null;
    comment.id = comment._id.toString();
    return comment;
  }

  async deleteComment(id) {
    await Comment.findByIdAndDelete(id);
  }
}

export default new CommentRepository();
