import Answer from '../models/Answer.js';
import { prisma } from '../config/prisma.js';

class AnswerRepository {
  async createAnswer(data) {
    const answer = new Answer(data);
    await answer.save();
    const obj = answer.toObject();
    obj.id = obj._id.toString();
    return obj;
  }

  async findAnswersByQuestionId(questionId) {
    const answers = await Answer.find({ questionId }).sort({ createdAt: 1 }).lean();
    return await this._populateAuthors(answers);
  }

  async findAnswerById(id) {
    const answer = await Answer.findById(id).lean();
    if (!answer) return null;
    
    answer.id = answer._id.toString();
    answer.author = await prisma.user.findUnique({
      where: { id: answer.authorId },
      select: { id: true, fullName: true, avatarUrl: true, reputation: true }
    });
    return answer;
  }

  async _populateAuthors(answers) {
    const authorIds = [...new Set(answers.map(a => a.authorId))];
    const authors = await prisma.user.findMany({
      where: { id: { in: authorIds } },
      select: { id: true, fullName: true, avatarUrl: true, reputation: true }
    });
    
    const authorMap = authors.reduce((acc, user) => {
      acc[user.id] = user;
      return acc;
    }, {});

    return answers.map(a => ({
      ...a,
      id: a._id.toString(),
      author: authorMap[a.authorId] || null
    }));
  }

  async updateAnswer(id, data) {
    return await Answer.findByIdAndUpdate(id, data, { new: true }).lean();
  }

  async deleteAnswer(id) {
    await Answer.findByIdAndDelete(id);
  }
}

export default new AnswerRepository();
