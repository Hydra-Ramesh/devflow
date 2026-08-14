import { prisma } from './src/config/prisma.js';

async function main() {
  try {
    const existingVote = await prisma.vote.findUnique({
      where: {
        userId_articleId: {
          userId: 'test',
          articleId: 'test'
        }
      }
    });
    console.log("Success:", existingVote);
  } catch (error) {
    console.error("Prisma Error:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
