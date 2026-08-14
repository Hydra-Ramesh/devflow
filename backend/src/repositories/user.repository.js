import { prisma } from '../config/prisma.js';
import Question from '../models/Question.js';
import Answer from '../models/Answer.js';

class UserRepository {
  async findUserById(id) {
    return await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        designation: true,
        company: true,
        linkedinUrl: true,
        githubUrl: true,
        portfolioUrl: true,
        reputation: true,
        createdAt: true,
      },
    });
  }

  async countUserQuestions(userId) {
    return await Question.countDocuments({ authorId: userId });
  }

  async countUserAnswers(userId) {
    return await Answer.countDocuments({ authorId: userId });
  }

  async findUserQuestions(userId) {
    const questions = await Question.find({ authorId: userId }).sort({ createdAt: -1 }).lean();
    
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true, avatarUrl: true, reputation: true }
    });

    return questions.map(q => ({
      ...q,
      id: q._id.toString(),
      author: user
    }));
  }

  async updateUser(userId, data) {
    return await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        designation: true,
        company: true,
        linkedinUrl: true,
        githubUrl: true,
        portfolioUrl: true,
        reputation: true,
      }
    });
  }

  async findBookmark(userId, questionId) {
    return await prisma.bookmark.findFirst({
      where: { userId, questionId },
    });
  }

  async createBookmark(userId, questionId) {
    return await prisma.bookmark.create({
      data: { userId, questionId },
    });
  }

  async deleteBookmark(bookmarkId) {
    return await prisma.bookmark.delete({
      where: { id: bookmarkId },
    });
  }

  async findUserBookmarks(userId) {
    const bookmarks = await prisma.bookmark.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    const questionIds = bookmarks.map(b => b.questionId);
    
    const questions = await Question.find({ _id: { $in: questionIds } }).lean();
    
    const authorIds = [...new Set(questions.map(q => q.authorId))];
    const authors = await prisma.user.findMany({
      where: { id: { in: authorIds } },
      select: { id: true, fullName: true, avatarUrl: true, reputation: true }
    });
    const authorMap = authors.reduce((acc, user) => {
      acc[user.id] = user;
      return acc;
    }, {});

    const enrichedQuestions = questions.map(q => ({
      ...q,
      id: q._id.toString(),
      author: authorMap[q.authorId] || null
    }));

    return bookmarks.map(b => {
      const q = enrichedQuestions.find(eq => eq.id === b.questionId);
      return { ...b, question: q || null };
    });
  }

  async getLeaderboard(skip = 0, take = 50) {
    const users = await prisma.user.findMany({
      orderBy: { reputation: 'desc' },
      skip,
      take,
      select: {
        id: true,
        fullName: true,
        avatarUrl: true,
        designation: true,
        company: true,
        reputation: true,
      }
    });

    // Populate counts from Mongo manually
    const enrichedUsers = await Promise.all(users.map(async (u) => {
      const questions = await this.countUserQuestions(u.id);
      const answers = await this.countUserAnswers(u.id);
      return {
        ...u,
        _count: { questions, answers }
      };
    }));

    return enrichedUsers;
  }

  async findUsers(q = '', skip = 0, take = 50) {
    const whereClause = q
      ? {
          OR: [
            { fullName: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
            { designation: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};

    const [total, users] = await Promise.all([
      prisma.user.count({ where: whereClause }),
      prisma.user.findMany({
        where: whereClause,
        orderBy: { reputation: 'desc' },
        skip,
        take,
        select: {
          id: true,
          fullName: true,
          avatarUrl: true,
          designation: true,
          company: true,
          reputation: true,
        }
      })
    ]);

    // Populate counts from Mongo manually
    const enrichedUsers = await Promise.all(users.map(async (u) => {
      const questions = await this.countUserQuestions(u.id);
      const answers = await this.countUserAnswers(u.id);
      return {
        ...u,
        _count: { questions, answers }
      };
    }));

    return { users: enrichedUsers, total };
  }
}

export default new UserRepository();
