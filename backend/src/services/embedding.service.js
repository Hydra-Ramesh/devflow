import { GoogleGenerativeAI } from '@google/generative-ai';
import ApiKeyManager from '../utils/ApiKeyManager.js';
import qdrantService from './qdrant.service.js';

// Setup Gemini API Key Manager
const geminiKeys = process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '';
const geminiKeyManager = new ApiKeyManager(geminiKeys);

function objectIdToUuid(objectIdStr) {
  const hex = (objectIdStr || '').toString().padEnd(32, '0');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20,32)}`;
}

class EmbeddingService {
  /**
   * Helper method to call Gemini Embedding API with rotation
   */
  async generateEmbedding(text) {
    return await geminiKeyManager.executeWithRotation(async (apiKey) => {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-embedding-2' });
      const result = await model.embedContent(text);
      return result.embedding.values;
    });
  }

  /**
   * Index a Question into Qdrant
   */
  async indexQuestion(question) {
    try {
      const text = `Question Title: ${question.title}\nQuestion Tags: ${question.tags?.join(', ')}\nContent: (No extra content available)`;
      const vector = await this.generateEmbedding(text);
      
      await qdrantService.upsertPoints([{
        id: objectIdToUuid(question.id || question._id),
        vector: vector,
        payload: {
          entityId: question.id || question._id.toString(),
          type: 'QUESTION',
          title: question.title,
          tags: question.tags,
        }
      }]);
    } catch (error) {
      console.error('Failed to index Question into Qdrant:', error);
    }
  }

  /**
   * Index an Article into Qdrant
   */
  async indexArticle(article) {
    try {
      const text = `Article Title: ${article.title}\nContent: ${article.content.substring(0, 8000)}`;
      const vector = await this.generateEmbedding(text);
      
      await qdrantService.upsertPoints([{
        id: objectIdToUuid(article.id || article._id),
        vector: vector,
        payload: {
          entityId: article.id || article._id.toString(),
          type: 'ARTICLE',
          title: article.title,
          tags: article.tags || [],
          content: article.content.substring(0, 1000) // Store snippet for context retrieval
        }
      }]);
    } catch (error) {
      console.error('Failed to index Article into Qdrant:', error);
    }
  }

  /**
   * Index an Answer into Qdrant
   */
  async indexAnswer(answer) {
    try {
      const text = `Answer Content: ${answer.content.substring(0, 8000)}`;
      const vector = await this.generateEmbedding(text);
      
      await qdrantService.upsertPoints([{
        id: objectIdToUuid(answer.id || answer._id),
        vector: vector,
        payload: {
          entityId: answer.id || answer._id.toString(),
          type: 'ANSWER',
          content: answer.content.substring(0, 1000)
        }
      }]);
    } catch (error) {
      console.error('Failed to index Answer into Qdrant:', error);
    }
  }

  /**
   * Index a Comment into Qdrant
   */
  async indexComment(comment) {
    try {
      const text = `Comment Content: ${comment.content.substring(0, 8000)}`;
      const vector = await this.generateEmbedding(text);
      
      await qdrantService.upsertPoints([{
        id: objectIdToUuid(comment.id || comment._id),
        vector: vector,
        payload: {
          entityId: comment.id || comment._id.toString(),
          type: 'COMMENT',
          content: comment.content.substring(0, 1000)
        }
      }]);
    } catch (error) {
      console.error('Failed to index Comment into Qdrant:', error);
    }
  }

  /**
   * Index a User into Qdrant
   */
  async indexUser(user) {
    try {
      // Prisma user ID is UUID, but objectIdToUuid expects 24 char hex. Wait, if it's already UUID, we don't need objectIdToUuid.
      // But qdrant id must be UUID.
      const userId = user.id;
      
      const text = `User Profile:
Name: ${user.fullName || 'Unknown'}
Email: ${user.email}
Company: ${user.company || 'N/A'}
Designation: ${user.designation || 'N/A'}
Reputation: ${user.reputation || 0}`;

      const vector = await this.generateEmbedding(text);
      
      await qdrantService.upsertPoints([{
        id: userId, // Assuming user.id from Prisma is already a valid UUID string
        vector: vector,
        payload: {
          entityId: userId,
          type: 'USER',
          title: user.fullName || user.email,
          content: `Designation: ${user.designation}, Company: ${user.company}, Reputation: ${user.reputation}`
        }
      }]);
    } catch (error) {
      console.error('Failed to index User into Qdrant:', error);
    }
  }
}

export default new EmbeddingService();
