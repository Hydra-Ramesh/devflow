import 'dotenv/config';
import { faker } from '@faker-js/faker';
import mongoose from 'mongoose';
import { prisma } from '../src/config/prisma.js';
import Question from '../src/models/Question.js';
import Article from '../src/models/Article.js';

async function seedData() {
  console.log('Connecting to databases...');
  
  // Connect MongoDB
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // We need an author for the questions. Let's create a dummy author in Postgres if one doesn't exist, or just fetch the first one.
  let author = await prisma.user.findFirst();
  
  if (!author) {
    author = await prisma.user.create({
      data: {
        email: faker.internet.email(),
        passwordHash: 'dummyhash',
        fullName: faker.person.fullName(),
        reputation: 1500,
      }
    });
    console.log('Created a dummy author user.');
  }

  console.log(`Using author ID: ${author.id}`);
  
  const questions = [];
  const tagsPool = ['javascript', 'react', 'nodejs', 'python', 'django', 'css', 'html', 'database', 'mongodb', 'postgres', 'docker', 'aws', 'typescript', 'java', 'spring', 'go', 'rust'];

  console.log('Generating 50 questions...');
  
  for (let i = 0; i < 50; i++) {
    // Pick 2-4 random tags
    const numTags = faker.number.int({ min: 1, max: 4 });
    const tags = [];
    for (let j = 0; j < numTags; j++) {
      tags.push(faker.helpers.arrayElement(tagsPool));
    }
    const uniqueTags = [...new Set(tags)];

    questions.push({
      title: faker.lorem.sentence({ min: 5, max: 10 }).replace('.', '?'),
      content: faker.lorem.paragraphs(3, '\n\n'),
      tags: uniqueTags,
      authorId: author.id,
      viewCount: faker.number.int({ min: 0, max: 1000 }),
      createdAt: faker.date.past({ years: 1 }),
      updatedAt: new Date()
    });
  }

  // Insert into MongoDB
  await Question.insertMany(questions);
  
  console.log('Successfully seeded 50 questions into MongoDB.');

  console.log('Generating 10 articles...');
  const articles = [];
  
  for (let i = 0; i < 10; i++) {
    articles.push({
      title: faker.lorem.sentence({ min: 4, max: 8 }),
      content: faker.lorem.paragraphs(5, '\n\n'),
      authorId: author.id,
      status: 'PUBLISHED',
      viewCount: faker.number.int({ min: 0, max: 500 }),
      createdAt: faker.date.past({ years: 1 }),
      updatedAt: new Date()
    });
  }

  await Article.insertMany(articles);
  console.log('Successfully seeded 10 articles into MongoDB.');

  await mongoose.disconnect();
  await prisma.$disconnect();
  console.log('Seeding complete.');
}

seedData().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
