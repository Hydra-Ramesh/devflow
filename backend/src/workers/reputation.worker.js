import { Queue, Worker } from 'bullmq';
import voteRepository from '../repositories/vote.repository.js';
import { emailQueue } from './email.worker.js';

const connection = { url: process.env.REDIS_URL };

export const reputationQueue = new Queue('reputation-queue', { connection });

const reputationWorker = new Worker(
  'reputation-queue',
  async (job) => {
    const { authorId, repDiff } = job.data;

    try {
      if (repDiff !== 0) {
        const updatedUser = await voteRepository.updateAuthorReputation(authorId, repDiff);
        
        if (repDiff > 0) { // Only check on positive changes
          const milestones = [100, 500, 1000, 5000];
          const oldRep = updatedUser.reputation - repDiff;
          const crossedMilestone = milestones.find(m => oldRep < m && updatedUser.reputation >= m);
          
          if (crossedMilestone && updatedUser.email) {
            await emailQueue.add('achievement-email', {
              type: 'achievement',
              payload: {
                email: updatedUser.email,
                name: updatedUser.fullName,
                reputation: crossedMilestone
              }
            });
          }
        }
      }
    } catch (error) {
      console.error('Reputation Worker failed:', error);
    }
  },
  { connection }
);

reputationWorker.on('failed', (job, err) => {
  console.error(`Reputation job ${job?.id} failed with error ${err.message}`);
});

console.log('Reputation Worker started');
