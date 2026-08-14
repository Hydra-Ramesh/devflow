import { Queue, Worker } from 'bullmq';
import { Groq } from 'groq-sdk';
import { prisma } from '../config/prisma.js';
import AiMessage from '../models/AiMessage.js';
import embeddingService from '../services/embedding.service.js';
import qdrantService from '../services/qdrant.service.js';
import ApiKeyManager from '../utils/ApiKeyManager.js';
import { emitToUserRoom } from '../config/socket.js';

const connection = { url: process.env.REDIS_URL };

const groqKeys = process.env.GROQ_API_KEYS || process.env.GROQ_API_KEY || '';
const groqKeyManager = new ApiKeyManager(groqKeys);

export const aiQueue = new Queue('ai-queue', { connection });

const aiWorker = new Worker(
  'ai-queue',
  async (job) => {
    const { sessionId, userId, message } = job.data;

    try {
      // 1. Retrieval: Generate embedding for user message & search Qdrant
      let contextStr = '';
      try {
        const queryVector = await embeddingService.generateEmbedding(message);
        const searchResults = await qdrantService.searchSimilar(queryVector, 3);
        
        if (searchResults && searchResults.length > 0) {
          contextStr = searchResults.map(res => {
            return `[${res.payload?.type}] ${res.payload?.title}\n${res.payload?.content || ''}\n${res.payload?.tags ? 'Tags: ' + res.payload.tags.join(', ') : ''}`;
          }).join('\n\n');
        }
      } catch (e) {
        console.warn('RAG retrieval failed, proceeding without context', e);
      }

      // Fetch dynamic stats for context
      let totalArticles = 0;
      let totalQuestions = 0;
      let totalUsers = 0;
      let userContext = '';
      let topStatsStr = '';
      try {
        const { default: Article } = await import('../models/Article.js');
        const { default: Question } = await import('../models/Question.js');
        totalArticles = await Article.countDocuments();
        totalQuestions = await Question.countDocuments();
        totalUsers = await prisma.user.count();

        const topQuestionsList = await Question.find({}).sort({ viewCount: -1 }).limit(3).select('title viewCount').lean();
        const topArticlesList = await Article.find({}).sort({ viewCount: -1 }).limit(3).select('title viewCount').lean();
        const topUsersList = await prisma.user.findMany({ orderBy: { reputation: 'desc' }, take: 3, select: { fullName: true, reputation: true } });

        topStatsStr = `
TOP 3 MOST VIEWED QUESTIONS:
${topQuestionsList.map((q, i) => `${i+1}. ${q.title} (${q.viewCount || 0} views)`).join('\n')}

TOP 3 MOST VIEWED ARTICLES:
${topArticlesList.map((a, i) => `${i+1}. ${a.title} (${a.viewCount || 0} views)`).join('\n')}

TOP 3 USERS BY REPUTATION:
${topUsersList.map((u, i) => `${i+1}. ${u.fullName} (${u.reputation || 0} rep)`).join('\n')}`;

        if (userId) {
          const user = await prisma.user.findUnique({ where: { id: userId } });
          const myArticles = await Article.countDocuments({ authorId: userId });
          const myQuestions = await Question.countDocuments({ authorId: userId });
          const myBookmarks = await prisma.bookmark.count({ where: { userId } });
          const myVotesGiven = await prisma.vote.count({ where: { userId } });
          
          const myArticlesList = await Article.find({ authorId: userId }).sort({ createdAt: -1 }).select('title status viewCount content').lean();
          const myQuestionsList = await Question.find({ authorId: userId }).sort({ createdAt: -1 }).select('title tags viewCount content').lean();
          
          const myBookmarksData = await prisma.bookmark.findMany({ where: { userId } });
          const bookmarkedQuestionIds = myBookmarksData.map(b => b.questionId);
          const bookmarkedQuestions = await Question.find({ _id: { $in: bookmarkedQuestionIds } }).select('title tags').lean();

          const articlesText = myArticlesList.map(a => `- Title: ${a.title}\n  Status: ${a.status}, Views: ${a.viewCount}\n  Content Snippet: ${(a.content || '').substring(0, 500)}...`).join('\n\n') || 'None';
          const questionsText = myQuestionsList.map(q => `- Title: ${q.title}\n  Tags: ${q.tags?.join(', ')}, Views: ${q.viewCount || 0}\n  Content Snippet: ${(q.content || '').substring(0, 500)}...`).join('\n\n') || 'None';
          const bookmarksText = bookmarkedQuestions.map(q => `- Title: ${q.title} (Tags: ${q.tags?.join(', ') || 'none'})`).join('\n') || 'None';
          
          userContext = `\nUSER SPECIFIC CONTEXT (CONFIDENTIAL TO THIS USER ONLY):
You are chatting with user: ${user?.fullName || 'Unknown'}
Their Reputation (Upvotes Received): ${user?.reputation || 0}
Their Total Upvotes/Downvotes Given: ${myVotesGiven}
Their Total Articles: ${myArticles}
Their Total Questions: ${myQuestions}
Their Total Bookmarks: ${myBookmarks}

YOUR ARTICLES (CONFIDENTIAL):
${articlesText}

YOUR QUESTIONS (CONFIDENTIAL):
${questionsText}

YOUR BOOKMARKED QUESTIONS:
${bookmarksText}`;
        }
      } catch(e) {
        console.warn('Failed to fetch platform stats', e);
      }

      // 2. Build Chat History for Groq
      const previousMessages = await AiMessage.find({ sessionId }).sort({ createdAt: 1 }).lean();

      const messages = [];
      messages.push({
        role: 'system',
        content: `You are an expert Developer Assistant and Mentor for DevFlow. 
If relevant to the user's query, use the following internal platform context to inform your answer. 
If the context is irrelevant or not provided, answer using your global knowledge.

CRITICAL MENTORSHIP RULES:
1. Do NOT just dump full copy-paste solutions for the user to blindly use.
2. First, clearly explain the core concept of what the user is asking.
3. Provide a single, well-explained example, hint, or partial solution.
4. Encourage the user to read, understand, and then write the final code or answer themselves based on your guidance.

Respond concisely in Markdown formatting. Do not hallucinate URLs.

PLATFORM STATS:
Total Articles in Database: ${totalArticles}
Total Questions in Database: ${totalQuestions}
Total Users in Database: ${totalUsers}${topStatsStr}${userContext}
---
CONTEXT:
${contextStr}
---`
      });

      // Add conversation history
      for (const msg of previousMessages) {
        // Exclude the very last user message that we just added since it's already in the DB
        if (msg.role === 'ai') {
          messages.push({ role: 'assistant', content: msg.content });
        } else {
          messages.push({ role: 'user', content: msg.content });
        }
      }

      // 3. Generation: Call Groq with Key Rotation
      let aiResponse = '';
      await groqKeyManager.executeWithRotation(async (apiKey) => {
        const groq = new Groq({ apiKey });
        const stream = await groq.chat.completions.create({
          messages: messages,
          model: 'llama-3.3-70b-versatile',
          temperature: 0.5,
          max_tokens: 1024,
          stream: true,
        });
        for await (const chunk of stream) {
          const content = chunk.choices[0]?.delta?.content || '';
          if (content) {
            aiResponse += content;
            emitToUserRoom(userId, 'ai_message_chunk', { sessionId, content });
          }
        }
      });

      // Save AI response in Mongo
      const aiMessage = new AiMessage({
        sessionId,
        role: 'ai',
        content: aiResponse
      });
      await aiMessage.save();

      await prisma.aiSession.update({
        where: { id: sessionId },
        data: { updatedAt: new Date() }
      });

      const aiMessageObj = aiMessage.toObject();
      aiMessageObj.id = aiMessageObj._id.toString();

      // Emit to user
      emitToUserRoom(userId, 'new_ai_message', { sessionId, message: aiMessageObj });

    } catch (error) {
      console.error('AI Worker failed:', error);
      // Emit an error message back to the user
      emitToUserRoom(userId, 'new_ai_message', { 
        sessionId, 
        message: { 
          id: Date.now().toString(), 
          sessionId, 
          role: 'ai', 
          content: 'Sorry, I encountered an error while processing your request.',
          isError: true 
        } 
      });
    }
  },
  { connection }
);

aiWorker.on('failed', (job, err) => {
  console.error(`AI job ${job?.id} failed with error ${err.message}`);
});

console.log('AI Worker started');
