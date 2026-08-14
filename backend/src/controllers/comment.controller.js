import commentService from '../services/comment.service.js';
import catchAsync from '../utils/catchAsync.js';

export const createComment = catchAsync(async (req, res) => {
  const { entity_type, entity_id, content, parentId } = req.body;
  const authorId = req.user.id;

  const comment = await commentService.createComment({ entity_type, entity_id, content, authorId, parentId });

  res.status(201).json({ message: 'Comment added successfully', comment });
});

export const updateComment = catchAsync(async (req, res) => {
  const { content } = req.body;
  const comment = await commentService.updateComment(req.params.id, req.user.id, content);
  res.status(200).json({ message: 'Comment updated successfully', comment });
});

export const deleteComment = catchAsync(async (req, res) => {
  await commentService.deleteComment(req.params.id, req.user.id);
  res.status(200).json({ message: 'Comment deleted successfully' });
});

export const voteComment = catchAsync(async (req, res) => {
  const { value } = req.body; // 1 for upvote, -1 for downvote, 0 to remove vote
  const comment = await commentService.voteComment(req.params.id, req.user.id, value);
  res.status(200).json({ message: 'Vote recorded', comment });
});
