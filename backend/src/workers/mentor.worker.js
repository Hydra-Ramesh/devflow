import { Queue, Worker } from 'bullmq';
import { Groq } from 'groq-sdk';
import { prisma } from '../config/prisma.js';
import Answer from '../models/Answer.js';
import ApiKeyManager from '../utils/ApiKeyManager.js';
import answerService from '../services/answer.service.js';

const connection = { url: process.env.REDIS_URL };

const groqKeys = process.env.GROQ_API_KEYS || process.env.GROQ_API_KEY || '';
const groqKeyManager = new ApiKeyManager(groqKeys);

export const mentorQueue = new Queue('mentor-queue', { connection });

// Ensure AI Mentor user exists
let aiMentorId = null;
async function getAiMentorId() {
  if (aiMentorId) return aiMentorId;
  let mentor = await prisma.user.findFirst({ where: { email: 'ai.mentor@devflow.app' } });
  if (!mentor) {
    mentor = await prisma.user.create({
      data: {
        email: 'ai.mentor@devflow.app',
        fullName: 'DevFlow Copilot',
        avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=devflow',
        designation: 'AI Mentor',
        role: 'USER',
        passwordHash: 'no-login',
        reputation: 9999
      }
    });
  }
  aiMentorId = mentor.id;
  return mentor.id;
}

const mentorWorker = new Worker(
  'mentor-queue',
  async (job) => {
    console.log(`[AI Mentor] Received job for question ${job.data.questionId}`);
    const { questionId, title, content, tags } = job.data;
    
    try {
      const apiKey = groqKeyManager.getNextKey();
      if (!apiKey) throw new Error('No Groq API keys available');
      
      const groq = new Groq({ apiKey });
      
      const systemPrompt = `You are the DevFlow AI Mentor, an expert senior developer.
Your goal is to provide highly contextual, accurate, and concise answers.
- Carefully analyze the user's specific question before answering.
- Adapt your response format to the type of question. If it's a theoretical or architectural question, explain the concepts without forcing code examples.
- Only provide code examples if they are strictly necessary, directly relevant, or explicitly requested.
- Structure your answer cleanly with Markdown.
- Be encouraging, professional, and get straight to the point.`;

      const userPrompt = `Question Title: ${title}\nQuestion Content: ${content}\nTags: ${tags.join(', ')}`;

      const completion = await groq.chat.completions.create({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        model: 'llama-3.1-8b-instant',
        temperature: 0.5,
      });

      const answerContent = completion.choices[0]?.message?.content;
      if (answerContent) {
        const authorId = await getAiMentorId();
        
        await answerService.createAnswer({
          question_id: questionId,
          content: answerContent,
          authorId
        });
        
        console.log(`Generated AI Mentor answer for question ${questionId}`);
      }
    } catch (error) {
      console.error('AI Mentor failed:', error.message);
    }
  },
  { connection }
);

console.log('AI Mentor Worker started');

export default mentorWorker;
