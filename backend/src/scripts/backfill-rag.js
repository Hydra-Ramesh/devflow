import 'dotenv/config';
import { connectMongoDB } from '../config/mongodb.js';
import Article from '../models/Article.js';
import Question from '../models/Question.js';
import Answer from '../models/Answer.js';
import Comment from '../models/Comment.js';
import { prisma } from '../config/prisma.js';
import { embeddingQueue } from '../workers/embedding.worker.js';
import mongoose from 'mongoose';

async function backfill() {
  try {
    await connectMongoDB();
    
    console.log('Fetching PUBLISHED Articles...');
    const articles = await Article.find({ status: 'PUBLISHED' }).lean();
    console.log(`Found ${articles.length} published articles.`);
    
    for (const article of articles) {
      await embeddingQueue.add('index-article', {
        type: 'index-article',
        payload: {
          ...article,
          id: article._id.toString()
        }
      });
    }
    console.log('Successfully queued all published articles for indexing.');

    console.log('Fetching Questions...');
    const questions = await Question.find({}).lean();
    console.log(`Found ${questions.length} questions.`);
    
    for (const question of questions) {
      await embeddingQueue.add('index-question', {
        type: 'index-question',
        payload: {
          ...question,
          id: question._id.toString()
        }
      });
    }
    console.log('Successfully queued all questions for indexing.');

    console.log('Fetching Answers...');
    const answers = await Answer.find({}).lean();
    console.log(`Found ${answers.length} answers.`);
    
    for (const answer of answers) {
      await embeddingQueue.add('index-answer', {
        type: 'index-answer',
        payload: {
          ...answer,
          id: answer._id.toString()
        }
      });
    }
    console.log('Successfully queued all answers for indexing.');

    console.log('Fetching Comments...');
    const comments = await Comment.find({}).lean();
    console.log(`Found ${comments.length} comments.`);
    
    for (const comment of comments) {
      await embeddingQueue.add('index-comment', {
        type: 'index-comment',
        payload: {
          ...comment,
          id: comment._id.toString()
        }
      });
    }
    console.log('Successfully queued all comments for indexing.');

    console.log('Fetching Users...');
    const users = await prisma.user.findMany({});
    console.log(`Found ${users.length} users.`);
    
    for (const user of users) {
      await embeddingQueue.add('index-user', {
        type: 'index-user',
        payload: user
      });
    }
    console.log('Successfully queued all users for indexing.');

    console.log('Backfill queuing complete! The background workers will process the queue.');
    
    // Allow queue to flush
    setTimeout(async () => {
      await mongoose.disconnect();
      process.exit(0);
    }, 2000);

  } catch (error) {
    console.error('Backfill failed:', error);
    process.exit(1);
  }
}

backfill();
