import Question from '../models/Question.js';
import { prisma } from '../config/prisma.js';

class QuestionRepository {
  async createQuestion(data) {
    const question = new Question(data);
    await question.save();
    const obj = question.toObject();
    obj.id = obj._id.toString();
    return obj;
  }

  async countQuestions(whereClause = {}) {
    return await Question.countDocuments(whereClause);
  }

  async findQuestions(whereClause = {}, skip = 0, take = 10, sort = { createdAt: -1 }) {
    const questions = await Question.find(whereClause)
      .sort(sort)
      .skip(skip)
      .limit(take)
      .lean();

    // Fetch authors
    const authorIds = [...new Set(questions.map(q => q.authorId))];
    const authors = await prisma.user.findMany({
      where: { id: { in: authorIds } },
      select: { id: true, fullName: true, avatarUrl: true, reputation: true }
    });
    
    const authorMap = authors.reduce((acc, user) => {
      acc[user.id] = user;
      return acc;
    }, {});

    // Fetch answer counts
    const { default: Answer } = await import('../models/Answer.js');
    const questionIds = questions.map(q => q._id.toString());
    const counts = await Answer.aggregate([
      { $match: { questionId: { $in: questionIds } } },
      { $group: { _id: '$questionId', count: { $sum: 1 } } }
    ]);
    
    const countMap = counts.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    // Fetch comment counts
    const { default: Comment } = await import('../models/Comment.js');
    const commentCounts = await Comment.aggregate([
      { $match: { questionId: { $in: questionIds } } },
      { $group: { _id: '$questionId', count: { $sum: 1 } } }
    ]);

    const commentCountMap = commentCounts.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    return questions.map(q => ({
      ...q,
      id: q._id.toString(),
      author: authorMap[q.authorId] || null,
      answersCount: countMap[q._id.toString()] || 0,
      commentsCount: commentCountMap[q._id.toString()] || 0
    }));
  }

  async findQuestionById(id) {
    const question = await Question.findById(id).lean();
    if (!question) return null;
    
    question.id = question._id.toString();

    // Fetch author
    question.author = await prisma.user.findUnique({
      where: { id: question.authorId },
      select: { id: true, fullName: true, avatarUrl: true, reputation: true, email: true }
    });

    const { default: Answer } = await import('../models/Answer.js');
    question.answersCount = await Answer.countDocuments({ questionId: id });

    return question;
  }

  async incrementViewCount(id) {
    return await Question.findByIdAndUpdate(id, { $inc: { viewCount: 1 } }, { new: true }).lean();
  }

  async updateQuestion(id, data) {
    const question = await Question.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
    if (!question) return null;
    question.id = question._id.toString();
    return question;
  }

  async deleteQuestion(id) {
    // Delete the question
    const question = await Question.findByIdAndDelete(id);
    if (!question) return false;

    // Delete associated answers and comments
    const { default: Answer } = await import('../models/Answer.js');
    const { default: Comment } = await import('../models/Comment.js');
    
    // Delete all answers for this question
    await Answer.deleteMany({ questionId: id });
    // Delete all comments for this question
    await Comment.deleteMany({ questionId: id });

    // Note: Votes and bookmarks for this question can also be deleted if necessary, 
    // but Prisma handles Prisma models so we must delete them via Prisma
    await prisma.vote.deleteMany({ where: { questionId: id } });
    await prisma.bookmark.deleteMany({ where: { questionId: id } });

    return true;
  }
}

export default new QuestionRepository();
