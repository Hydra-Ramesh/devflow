import { Queue, Worker } from 'bullmq';
import { Groq } from 'groq-sdk';
import { prisma } from '../config/prisma.js';
import Article from '../models/Article.js';
import ApiKeyManager from '../utils/ApiKeyManager.js';

const connection = { url: process.env.REDIS_URL };
const groqKeys = process.env.GROQ_API_KEYS || process.env.GROQ_API_KEY || '';
const groqKeyManager = new ApiKeyManager(groqKeys);

export const companyBlogQueue = new Queue('company-blog-queue', { connection });

// Set up a daily repeatable job
companyBlogQueue.add('fetch-daily-blogs', {}, {
  repeat: { pattern: '0 0 * * *' }, // Every day at midnight
  jobId: 'daily-company-blogs'
});

const companiesToFetch = ['Google', 'Microsoft', 'Meta', 'Vercel', 'Supabase'];

const companyBlogWorker = new Worker(
  'company-blog-queue',
  async (job) => {
    console.log('Running daily AI company blog fetcher...');
    
    try {
      // Find an admin user to act as the author, or use a placeholder
      const adminUser = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
      const authorId = adminUser ? adminUser.id : 'ai-system-agent';

      for (const company of companiesToFetch) {
        let content = '';
        let title = '';
        let tags = [];
        
        await groqKeyManager.executeWithRotation(async (apiKey) => {
          const groq = new Groq({ apiKey });
          const response = await groq.chat.completions.create({
            messages: [
              {
                role: 'system',
                content: `You are a tech journalist. Write a detailed, realistic blog post about recent technological advancements or open source releases from ${company}. Output valid JSON with the following keys: "title" (a catchy title), "content" (markdown formatted blog post), and "tags" (array of 3-5 relevant lowercase technical tags).`
              }
            ],
            model: 'llama-3.3-70b-versatile',
            temperature: 0.7,
            max_tokens: 1500,
            response_format: { type: "json_object" }
          });
          
          try {
            const parsed = JSON.parse(response.choices[0]?.message?.content || '{}');
            title = parsed.title || `${company} Engineering Update`;
            content = parsed.content || '';
            tags = parsed.tags || [company.toLowerCase(), 'tech'];
          } catch (e) {
            console.error('Failed to parse AI JSON', e);
          }
        });

        if (content) {
          await Article.create({
            title,
            content,
            tags,
            authorId,
            status: 'PUBLISHED',
            isAiGenerated: true,
            companySource: company,
          });
          console.log(`Successfully generated article for ${company}`);
        }
      }
    } catch (error) {
      console.error('Company Blog Worker failed:', error);
    }
  },
  { connection }
);

companyBlogWorker.on('failed', (job, err) => {
  console.error(`Company Blog job ${job?.id} failed with error ${err.message}`);
});

console.log('Company Blog Worker started');
