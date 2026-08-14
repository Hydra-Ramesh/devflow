import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from '../config/prisma.js';
import AiMessage from '../models/AiMessage.js';
import ApiError from '../utils/ApiError.js';
import { Groq } from 'groq-sdk';
import ApiKeyManager from '../utils/ApiKeyManager.js';
import embeddingService from './embedding.service.js';
import qdrantService from './qdrant.service.js';
import { aiQueue } from '../workers/ai.worker.js';

const groqKeys = process.env.GROQ_API_KEYS || process.env.GROQ_API_KEY || '';
const groqKeyManager = new ApiKeyManager(groqKeys);

class AiService {
  async suggestAnswer({ questionTitle, questionContent }) {
    if (!questionTitle || !questionContent) {
      throw new ApiError(400, 'Question title and content are required');
    }

    const prompt = `
      You are an expert Staff Software Engineer assisting another developer on a Stack Overflow style Q&A platform.
      Provide a highly accurate, concise, and helpful answer to the following question.
      Format your response in Markdown, using appropriate headings, code blocks with language tags, and bullet points.
      Do not include conversational filler like "Here is the answer" or "Hope this helps". Get straight to the technical solution.

      Question Title: ${questionTitle}
      Question Details: ${questionContent}
    `;

    return await groqKeyManager.executeWithRotation(async (apiKey) => {
      const groq = new Groq({ apiKey });
      const chatCompletion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.2,
      });
      return chatCompletion.choices[0]?.message?.content || '';
    });
  }

  async reviewCode({ code }) {
    if (!code) {
      throw new ApiError(400, 'Code snippet is required');
    }

    const prompt = `
      You are an expert Code Reviewer. Review the following code snippet.
      Identify any bugs, security vulnerabilities, performance issues, or style improvements.
      Format your response in Markdown.
      If the code looks perfect, say so. Otherwise, provide the corrected code in a code block.

      Code:
      \`\`\`
      ${code}
      \`\`\`
    `;

    return await groqKeyManager.executeWithRotation(async (apiKey) => {
      const groq = new Groq({ apiKey });
      const chatCompletion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.1,
      });
      return chatCompletion.choices[0]?.message?.content || '';
    });
  }

  async reviewArticle({ content }) {
    if (!content) {
      throw new ApiError(400, 'Content is required');
    }

    const prompt = `
      You are an expert Technical Editor. Review the following article/question content.
      Provide constructive feedback on clarity, grammar, tone, and technical accuracy.
      Format your response in Markdown, using bullet points for key suggestions.
      Do not rewrite the entire article, just point out areas for improvement.

      Content to review:
      ---
      ${content}
      ---
    `;

    return await groqKeyManager.executeWithRotation(async (apiKey) => {
      const groq = new Groq({ apiKey });
      const chatCompletion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.3,
      });
      return chatCompletion.choices[0]?.message?.content || '';
    });
  }

  async modifyContent({ content, prompt }) {
    if (!prompt) {
      throw new ApiError(400, 'Prompt is required');
    }

    const systemPrompt = `
      You are an expert Technical Writer and AI Assistant.
      Your task is to ${content ? 'modify the provided Markdown content' : 'generate new Markdown content'} according to the user's instructions.
      Please format the response in high-quality standard Markdown (Readme format) with appropriate headings, bullet points, and code blocks where necessary.
      Return ONLY the Markdown content. Do not include any explanations, conversational filler, or wrap the response in markdown code blocks unless the content itself is a code block.
      
      User's Instructions: ${prompt}
      
      ${content ? `Content to modify:\n---\n${content}\n---` : ''}
    `;

    return await groqKeyManager.executeWithRotation(async (apiKey) => {
      const groq = new Groq({ apiKey });
      const chatCompletion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: systemPrompt }],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.3,
      });
      
      let modifiedContent = chatCompletion.choices[0]?.message?.content || content || '';
      // Strip markdown code block wrapping if the LLM adds it around the whole output
      if (modifiedContent.startsWith('\`\`\`markdown')) {
        modifiedContent = modifiedContent.replace(/^\`\`\`markdown\n/, '').replace(/\n\`\`\`$/, '');
      } else if (modifiedContent.startsWith('\`\`\`')) {
        modifiedContent = modifiedContent.replace(/^\`\`\`\n/, '').replace(/\n\`\`\`$/, '');
      }
      
      return modifiedContent;
    });
  }

  async getAiSessions(userId) {
    return await prisma.aiSession.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' }
    });
  }

  async getAiSessionById(userId, sessionId) {
    const session = await prisma.aiSession.findFirst({
      where: { id: sessionId, userId }
    });

    if (session) {
      const messages = await AiMessage.find({ sessionId }).sort({ createdAt: 1 }).lean();
      session.messages = messages.map(m => ({ ...m, id: m._id.toString() }));
    }

    return session;
  }

  async sendAiMessage({ userId, sessionId, message }) {
    let session;
    if (sessionId) {
      session = await prisma.aiSession.findFirst({ where: { id: sessionId, userId } });
      if (!session) throw new ApiError(404, 'Session not found');
    } else {
      session = await prisma.aiSession.create({
        data: {
          userId,
          title: message.substring(0, 50) + (message.length > 50 ? '...' : '')
        }
      });
    }

    // Save user message in Mongo
    const userMessage = new AiMessage({
      sessionId: session.id,
      role: 'user',
      content: message
    });
    await userMessage.save();

    // Dispatch to background worker
    await aiQueue.add('generate-ai-response', {
      sessionId: session.id,
      userId,
      message
    });

    return { session, message: { status: 'processing', role: 'ai' } };
  }

  async deleteAiSession(userId, sessionId) {
    const session = await prisma.aiSession.findFirst({ where: { id: sessionId, userId } });
    if (!session) throw new ApiError(404, 'Session not found');
    
    await AiMessage.deleteMany({ sessionId });
    await prisma.aiSession.delete({ where: { id: sessionId } });
  }

  async deleteAiMessage(userId, sessionId, messageId) {
    const session = await prisma.aiSession.findFirst({ where: { id: sessionId, userId } });
    if (!session) throw new ApiError(404, 'Session not found');
    
    const message = await AiMessage.findById(messageId).lean();
    if (!message || message.sessionId !== sessionId) throw new ApiError(404, 'Message not found');

    await AiMessage.findByIdAndDelete(messageId);
  }
}

export default new AiService();
