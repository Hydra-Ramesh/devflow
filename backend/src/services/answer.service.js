import answerRepository from '../repositories/answer.repository.js';
import commentRepository from '../repositories/comment.repository.js';
import questionRepository from '../repositories/question.repository.js';
import { redis } from '../config/redis.js';
import { emitToQuestionRoom } from '../config/socket.js';
import notificationService from './notification.service.js';
import { emailQueue } from '../workers/email.worker.js';
import { embeddingQueue } from '../workers/embedding.worker.js';
import { prisma } from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';
import Answer from '../models/Answer.js'; // to unaccept all directly if needed

class AnswerService {
  async createAnswer({ question_id, content, authorId }) {
    if (!question_id || !content) {
      throw new ApiError(400, 'Question ID and content are required');
    }

    const answer = await answerRepository.createAnswer({
      questionId: question_id,
      authorId,
      content,
    });

    embeddingQueue.add('index-answer', {
      type: 'index-answer',
      payload: answer
    });

    // Populate author
    const author = await prisma.user.findUnique({ where: { id: authorId } });

    const formattedAnswer = {
      ...answer,
      author: {
        full_name: author?.fullName,
        avatar_url: author?.avatarUrl,
        reputation: author?.reputation,
      },
      created_at: answer.createdAt,
      is_accepted: answer.isAccepted,
      upvotes: 0,
      downvotes: 0,
      content
    };

    if (redis) {
      await redis.del(`answers:question:${question_id}`);
      await redis.del(`question:${question_id}`);
      const keys = await redis.keys('questions:feed:*');
      if (keys.length > 0) await redis.del(...keys);
    }
    
    emitToQuestionRoom(question_id, 'new_answer', formattedAnswer);

    // Notification & Email
    try {
      const q = await questionRepository.findQuestionById(question_id);
      if (q && q.authorId !== authorId) {
        await notificationService.createNotification({
          recipientId: q.authorId,
          actorId: authorId,
          type: 'ANSWER',
          entityId: question_id
        });

        if (q.author?.email) {
          emailQueue.add('answer-email', {
            type: 'answer-notification',
            payload: {
              email: q.author.email,
              name: q.author.fullName,
              questionTitle: q.title,
              link: `http://localhost:5174/question/${question_id}`
            }
          });
        }
      }
    } catch (err) {
      console.error('Failed to create notification or email', err);
    }

    return formattedAnswer;
  }

  async getAnswersForQuestion(questionId) {
    const cacheKey = `answers:question:${questionId}`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    }

    const answers = await answerRepository.findAnswersByQuestionId(questionId);

    const answerIds = answers.map(a => a.id);
    
    // Bulk fetch comments
    const commentsByAnswerId = await commentRepository.findCommentsByAnswerIds(answerIds);
    
    // Bulk fetch votes
    const votes = await prisma.vote.groupBy({
      by: ['answerId', 'value'],
      _count: { value: true },
      where: { answerId: { in: answerIds } }
    });

    const voteMap = votes.reduce((acc, vote) => {
      if (!acc[vote.answerId]) acc[vote.answerId] = { upvotes: 0, downvotes: 0 };
      if (vote.value === 1) acc[vote.answerId].upvotes = vote._count.value;
      if (vote.value === -1) acc[vote.answerId].downvotes = vote._count.value;
      return acc;
    }, {});

    const enrichedAnswers = answers.map(a => {
      const upvotes = voteMap[a.id]?.upvotes || 0;
      const downvotes = voteMap[a.id]?.downvotes || 0;
      const comments = commentsByAnswerId[a.id] || [];

      return {
        ...a,
        author: {
          full_name: a.author?.fullName,
          avatar_url: a.author?.avatarUrl,
          reputation: a.author?.reputation,
        },
        created_at: a.createdAt,
        is_accepted: a.isAccepted,
        upvotes: upvotes - downvotes,
        comments: comments.map(c => ({
          id: c.id,
          content: c.content,
          created_at: c.createdAt,
          parentId: c.parentId,
          authorId: c.authorId,
          upvotes: c.upvotes?.length || 0,
          downvotes: c.downvotes?.length || 0,
          author: {
            full_name: c.author?.fullName,
            avatar_url: c.author?.avatarUrl,
          }
        }))
      };
    });

    const responseData = { answers: enrichedAnswers    };

    if (redis && enrichedAnswers.length > 0) {
      await redis.setex(cacheKey, 3600, JSON.stringify(responseData));
    }

    return responseData;
  }

  async acceptAnswer(id, userId) {
    const answer = await answerRepository.findAnswerById(id);
    
    if (!answer) {
      throw new ApiError(404, 'Answer not found');
    }

    const question = await questionRepository.findQuestionById(answer.questionId);

    if (!question || question.authorId !== userId) {
      throw new ApiError(403, 'Only the question author can accept an answer');
    }

    await Answer.updateMany({ questionId: answer.questionId }, { isAccepted: false });
    const updatedAnswer = await answerRepository.updateAnswer(id, { isAccepted: true });

    if (answer.authorId !== userId) {
      // Increment reputation via prisma
      const updatedUser = await prisma.user.update({
        where: { id: answer.authorId },
        data: { reputation: { increment: 15 } }
      });

      if (redis) await redis.del(`user:profile:${answer.authorId}`);
      
      const milestones = [100, 500, 1000, 5000];
      const oldRep = updatedUser.reputation - 15;
      const crossedMilestone = milestones.find(m => oldRep < m && updatedUser.reputation >= m);
      
      if (crossedMilestone && updatedUser.email) {
        emailQueue.add('achievement-email', {
          type: 'achievement',
          payload: {
            email: updatedUser.email,
            name: updatedUser.fullName,
            reputation: crossedMilestone
          }
        });
      }
    }

    if (redis) {
      await redis.del(`answers:question:${answer.questionId}`);
    }

    try {
      if (answer.authorId !== userId) {
        await notificationService.createNotification({
          recipientId: answer.authorId,
          actorId: userId,
          type: 'ACCEPT',
          entityId: answer.questionId
        });
      }
    } catch (err) {}

    return updatedAnswer;
  }
}

export default new AnswerService();
