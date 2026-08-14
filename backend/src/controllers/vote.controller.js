import voteService from '../services/vote.service.js';
import catchAsync from '../utils/catchAsync.js';

export const toggleVote = catchAsync(async (req, res) => {
  const { entity_type, entity_id, vote_type } = req.body;
  const voterId = req.user.id;

  const result = await voteService.toggleVote({ entity_type, entity_id, vote_type, voterId });
  res.status(200).json(result);
});
