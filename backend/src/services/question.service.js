import questionRepository from '../repositories/question.repository.js';
import commentRepository from '../repositories/comment.repository.js';
import { redis } from '../config/redis.js';
import { embeddingQueue } from '../workers/embedding.worker.js';
import ApiError from '../utils/ApiError.js';
import { processContentImages, cleanupDeletedImages } from '../utils/imageUtils.js';

class QuestionService {
  async createQuestion({ title, content, tags, authorId }) {
    if (!title || !content) {
      throw new ApiError(400, 'Title and content are required');
    }

    const processedContent = await processContentImages(content);

    const question = await questionRepository.createQuestion({
      title,
      content: processedContent,
      tags: tags || [],
      authorId,
    });

    if (redis) {
      await redis.del(`user:profile:${authorId}`);
      await redis.del('questions:feed:page:1:limit:10');
    }

    embeddingQueue.add('index-question', {
      type: 'index-question',
      payload: question
    });

    // Trigger AI Copilot Mentor to provide an initial answer
    import('../workers/mentor.worker.js').then(({ mentorQueue }) => {
      console.log('Successfully imported mentorQueue, adding job...');
      return mentorQueue.add('generate-answer', {
        questionId: question.id,
        title: question.title,
        content: question.content,
        tags: question.tags
      });
    }).catch(err => {
      console.error('Failed to trigger AI Mentor:', err);
    });

    return question;
  }

  async updateQuestion(id, userId, data) {
    const question = await questionRepository.findQuestionById(id);
    if (!question) throw new ApiError(404, 'Question not found');
    if (question.authorId !== userId) throw new ApiError(403, 'Unauthorized to edit this question');

    if (data.content) {
      await cleanupDeletedImages(question.content, data.content);
      data.content = await processContentImages(data.content);
    }

    const updatedQuestion = await questionRepository.updateQuestion(id, data);

    if (redis) {
      await redis.del(`question:${id}`);
      await redis.keys('questions:feed:*').then(async (keys) => {
        if (keys.length > 0) await redis.del(...keys);
      });
    }

    embeddingQueue.add('index-question', {
      type: 'index-question',
      payload: updatedQuestion
    });

    return updatedQuestion;
  }

  async deleteQuestion(id, userId) {
    const question = await questionRepository.findQuestionById(id);
    if (!question) throw new ApiError(404, 'Question not found');
    if (question.authorId !== userId) throw new ApiError(403, 'Unauthorized to delete this question');

    // Clean up images
    if (question.content) {
      await cleanupDeletedImages(question.content, '');
    }

    const success = await questionRepository.deleteQuestion(id);
    if (!success) throw new ApiError(500, 'Failed to delete question');

    if (redis) {
      await redis.del(`question:${id}`);
      await redis.keys('questions:feed:*').then(async (keys) => {
        if (keys.length > 0) await redis.del(...keys);
      });
      await redis.del(`user:profile:${userId}`);
    }

    // Attempt to remove from vector search
    embeddingQueue.add('delete-question', {
      type: 'delete-question',
      payload: { id }
    });

    return true;
  }

  async getQuestions({ q, page = 1, limit = 10, filter }) {
    const skip = (page - 1) * limit;
    
    const cacheKey = `questions:feed:v2:q:${q || ''}:page:${page}:limit:${limit}:filter:${filter || 'newest'}`;
      
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    }

    const whereClause = q ? { $text: { $search: q } } : {};
    let sort = { createdAt: -1 };
    
    if (filter === 'frequent') {
      sort = { viewCount: -1 };
    } else if (filter === 'unanswered') {
      const { default: Answer } = await import('../models/Answer.js');
      const { default: mongoose } = await import('mongoose');
      const answeredQuestionIds = await Answer.distinct('questionId');
      const validIds = answeredQuestionIds.filter(id => mongoose.isValidObjectId(id));
      whereClause._id = { $nin: validIds };
    }

    const [totalCount, questions] = await Promise.all([
      questionRepository.countQuestions(whereClause),
      questionRepository.findQuestions(whereClause, skip, limit, sort)
    ]);

    const enrichedQuestions = questions.map(q => ({
      ...q,
      author: {
        full_name: q.author?.fullName,
        avatar_url: q.author?.avatarUrl,
        reputation: q.author?.reputation,
      },
      created_at: q.createdAt,
    }));

    const responseData = { 
      questions: enrichedQuestions,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasMore: page * limit < totalCount
      }
    };

    if (redis) {
      await redis.setex(cacheKey, 15, JSON.stringify(responseData));
    }

    return responseData;
  }

  async getQuestionById(id) {
    const cacheKey = `question:${id}`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.question) {
          parsed.question.viewCount = (parsed.question.viewCount || 0) + 1;
        }
        await redis.setex(cacheKey, 300, JSON.stringify(parsed));
        questionRepository.incrementViewCount(id).catch(err => console.error('Failed to increment viewCount:', err));
        return parsed;
      }
    }

    const question = await questionRepository.findQuestionById(id);
    if (!question) {
      throw new ApiError(404, 'Question not found');
    }

    // Increment viewCount in memory for the response and cache
    question.viewCount = (question.viewCount || 0) + 1;
    
    // Fire off async DB update
    questionRepository.incrementViewCount(id).catch(err => console.error('Failed to increment viewCount:', err));

    // Fetch comments
    const comments = await commentRepository.findCommentsByQuestionId(id);

    const formattedQuestion = {
      ...question,
      created_at: question.createdAt,
      author: {
        full_name: question.author?.fullName,
        avatar_url: question.author?.avatarUrl,
        reputation: question.author?.reputation,
      },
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

    const responseData = { question: formattedQuestion };

    if (redis) {
      await redis.setex(cacheKey, 300, JSON.stringify(responseData));
    }

    return responseData;
  }
}

export default new QuestionService();
