import { prisma } from '../config/prisma.js';
import Question from '../models/Question.js';
import Answer from '../models/Answer.js';

class VoteRepository {
  async getEntity(entityType, entityId) {
    if (entityType === 'question') {
      return await Question.findById(entityId).lean();
    } else {
      return await Answer.findById(entityId).lean();
    }
  }

  async findVote(userId, entityType, entityId) {
    return await prisma.vote.findFirst({
      where: {
        userId,
        questionId: entityType === 'question' ? entityId : undefined,
        answerId: entityType === 'answer' ? entityId : undefined,
      }
    });
  }

  async deleteVote(id) {
    return await prisma.vote.delete({ where: { id } });
  }

  async updateVote(id, value) {
    return await prisma.vote.update({
      where: { id },
      data: { value }
    });
  }

  async createVote({ userId, value, entityType, entityId }) {
    return await prisma.vote.create({
      data: {
        userId,
        value,
        questionId: entityType === 'question' ? entityId : undefined,
        answerId: entityType === 'answer' ? entityId : undefined,
      }
    });
  }

  async updateAuthorReputation(authorId, diff) {
    return await prisma.user.update({
      where: { id: authorId },
      data: { reputation: { increment: diff } },
      select: { id: true, email: true, fullName: true, reputation: true }
    });
  }
}

export default new VoteRepository();
