import voteRepository from '../repositories/vote.repository.js';
import { emitToQuestionRoom } from '../config/socket.js';
import notificationService from './notification.service.js';
import { emailQueue } from '../workers/email.worker.js';
import { reputationQueue } from '../workers/reputation.worker.js';
import ApiError from '../utils/ApiError.js';

const REPUTATION = {
  UPVOTE: 10,
  DOWNVOTE: -2,
};

class VoteService {
  async toggleVote({ entity_type, entity_id, vote_type, voterId }) {
    if (!['question', 'answer'].includes(entity_type)) {
      throw new ApiError(400, 'Invalid entity type');
    }

    if (![1, -1, 0].includes(vote_type)) {
      throw new ApiError(400, 'Invalid vote type (must be 1, -1, or 0)');
    }

    const entity = await voteRepository.getEntity(entity_type, entity_id);

    if (!entity) {
      throw new ApiError(404, 'Entity not found');
    }

    const isSelfVote = entity.authorId === voterId;
    const existingVote = await voteRepository.findVote(voterId, entity_type, entity_id);
    const previousVoteType = existingVote ? existingVote.value : 0;

    if (previousVoteType === vote_type) {
      return { message: 'Vote unchanged', vote_type };
    }

    if (vote_type === 0) {
      if (existingVote) {
        await voteRepository.deleteVote(existingVote.id);
      }
    } else {
      if (existingVote) {
        await voteRepository.updateVote(existingVote.id, vote_type);
      } else {
        await voteRepository.createVote({
          userId: voterId,
          value: vote_type,
          entityType: entity_type,
          entityId: entity_id,
        });
      }
    }

    let repDiff = 0;
    if (previousVoteType === 1) repDiff -= REPUTATION.UPVOTE;
    if (previousVoteType === -1) repDiff -= REPUTATION.DOWNVOTE;
    
    if (vote_type === 1) repDiff += REPUTATION.UPVOTE;
    if (vote_type === -1) repDiff += REPUTATION.DOWNVOTE;

    if (!isSelfVote && repDiff !== 0) {
      await reputationQueue.add('update-rep', {
        authorId: entity.authorId,
        repDiff
      });
    }

    const targetQuestionId = entity_type === 'question' ? entity_id : entity.questionId;
    if (targetQuestionId) {
      emitToQuestionRoom(targetQuestionId, 'vote_update', {
        entity_type,
        entity_id,
        vote_type,
      });
    }

    // Notification
    try {
      if (!isSelfVote && vote_type !== 0) {
        await notificationService.createNotification({
          recipientId: entity.authorId,
          actorId: voterId,
          type: vote_type === 1 ? 'UPVOTE' : 'DOWNVOTE',
          entityId: targetQuestionId
        });
      }
    } catch (err) {}

    return { message: 'Vote recorded', vote_type };
  }
}

export default new VoteService();
