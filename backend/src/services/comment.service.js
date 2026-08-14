import commentRepository from '../repositories/comment.repository.js';
import questionRepository from '../repositories/question.repository.js';
import answerRepository from '../repositories/answer.repository.js';
import { redis } from '../config/redis.js';
import { emitToQuestionRoom } from '../config/socket.js';
import notificationService from './notification.service.js';
import { embeddingQueue } from '../workers/embedding.worker.js';
import { prisma } from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';

class CommentService {
  async createComment({ entity_type, entity_id, content, authorId, parentId }) {
    if (!entity_type || !entity_id || !content) {
      throw new ApiError(400, 'Entity type, entity ID, and content are required');
    }

    if (!['question', 'answer'].includes(entity_type)) {
      throw new ApiError(400, 'Entity type must be question or answer');
    }

    const comment = await commentRepository.createComment({
      content,
      authorId,
      questionId: entity_type === 'question' ? entity_id : undefined,
      answerId: entity_type === 'answer' ? entity_id : undefined,
      parentId: parentId || null
    });

    embeddingQueue.add('index-comment', {
      type: 'index-comment',
      payload: comment
    });

    const author = await prisma.user.findUnique({ where: { id: authorId } });

    const formattedComment = {
      ...comment,
      author: {
        full_name: author?.fullName,
        avatar_url: author?.avatarUrl,
        reputation: author?.reputation,
      },
      created_at: comment.createdAt,
      content,
    };

    let targetQuestionId = entity_id;
    if (entity_type === 'answer') {
      const answer = await answerRepository.findAnswerById(entity_id);
      if (answer) targetQuestionId = answer.questionId;
    }

    if (redis) {
      if (entity_type === 'question') {
        await redis.del(`question:${entity_id}`);
        const keys = await redis.keys('questions:feed:*');
        if (keys.length > 0) await redis.del(...keys);
      } else if (entity_type === 'answer' && targetQuestionId) {
        await redis.del(`answers:question:${targetQuestionId}`);
      }
    }
    
    if (targetQuestionId) {
      emitToQuestionRoom(targetQuestionId, 'new_comment', formattedComment);
    }

    // Send notification
    try {
      let recipientId;
      if (parentId) {
        const parentComment = await commentRepository.findCommentById(parentId);
        if (parentComment) recipientId = parentComment.authorId;
      } else if (entity_type === 'question') {
        const q = await questionRepository.findQuestionById(entity_id);
        if (q) recipientId = q.authorId;
      } else {
        const a = await answerRepository.findAnswerById(entity_id);
        if (a) recipientId = a.authorId;
      }

      if (recipientId && recipientId !== authorId) {
        await notificationService.createNotification({
          recipientId,
          actorId: authorId,
          type: 'COMMENT',
          entityId: targetQuestionId
        });
      }
    } catch (err) {
      console.error('Failed to create notification', err);
    }

    return formattedComment;
  }

  async updateComment(id, userId, content) {
    const comment = await commentRepository.findCommentById(id);
    if (!comment) throw new ApiError(404, 'Comment not found');
    if (comment.authorId !== userId) throw new ApiError(403, 'Unauthorized to edit this comment');

    const updated = await commentRepository.updateComment(id, { content });
    
    // Clear cache depending on entity type
    if (redis) {
      if (updated.questionId) await redis.del(`question:${updated.questionId}`);
      if (updated.answerId) {
        const answer = await answerRepository.findAnswerById(updated.answerId);
        if (answer) await redis.del(`answers:question:${answer.questionId}`);
      }
    }

    return updated;
  }

  async deleteComment(id, userId) {
    const comment = await commentRepository.findCommentById(id);
    if (!comment) throw new ApiError(404, 'Comment not found');
    if (comment.authorId !== userId) throw new ApiError(403, 'Unauthorized to delete this comment');

    await commentRepository.deleteComment(id);

    // Clear cache
    if (redis) {
      if (comment.questionId) {
        await redis.del(`question:${comment.questionId}`);
        const keys = await redis.keys('questions:feed:*');
        if (keys.length > 0) await redis.del(...keys);
      }
      if (comment.answerId) {
        const answer = await answerRepository.findAnswerById(comment.answerId);
        if (answer) await redis.del(`answers:question:${answer.questionId}`);
      }
    }

    return { message: 'Comment deleted successfully' };
  }

  async voteComment(id, userId, value) {
    const comment = await commentRepository.findCommentById(id);
    if (!comment) throw new ApiError(404, 'Comment not found');

    let upvotes = comment.upvotes || [];
    let downvotes = comment.downvotes || [];

    // Remove existing vote by user
    upvotes = upvotes.filter(u => u !== userId);
    downvotes = downvotes.filter(u => u !== userId);

    if (value === 1) upvotes.push(userId);
    else if (value === -1) downvotes.push(userId);
    // if value === 0, it just remains removed

    const updated = await commentRepository.updateComment(id, { upvotes, downvotes });

    if (redis) {
      if (updated.questionId) await redis.del(`question:${updated.questionId}`);
      if (updated.answerId) {
        const answer = await answerRepository.findAnswerById(updated.answerId);
        if (answer) await redis.del(`answers:question:${answer.questionId}`);
      }
    }

    const formattedComment = {
      ...updated,
      upvotes: updated.upvotes?.length || 0,
      downvotes: updated.downvotes?.length || 0,
    };

    return formattedComment;
  }
}

export default new CommentService();
