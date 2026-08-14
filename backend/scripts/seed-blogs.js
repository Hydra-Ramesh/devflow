import 'dotenv/config';
import { Queue } from 'bullmq';

const connection = { url: process.env.REDIS_URL };
const companyBlogQueue = new Queue('company-blog-queue', { connection });

async function seed() {
  console.log('Adding manual fetch job to company-blog-queue...');
  await companyBlogQueue.add('fetch-manual-blogs', {});
  console.log('Job added. Check server logs for generation progress.');
  process.exit(0);
}

seed().catch(console.error);
