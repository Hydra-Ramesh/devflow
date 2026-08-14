import aiService from '../services/ai.service.js';
import catchAsync from '../utils/catchAsync.js';

export const suggestAnswer = catchAsync(async (req, res) => {
  const answer = await aiService.suggestAnswer(req.body);
  res.status(200).json({ answer });
});

export const reviewCode = catchAsync(async (req, res) => {
  const review = await aiService.reviewCode(req.body);
  res.status(200).json({ review });
});

export const reviewArticle = catchAsync(async (req, res) => {
  const review = await aiService.reviewArticle(req.body);
  res.status(200).json({ review });
});

export const modifyContent = catchAsync(async (req, res) => {
  const modifiedContent = await aiService.modifyContent(req.body);
  res.status(200).json({ modifiedContent });
});

export const getAiSessions = catchAsync(async (req, res) => {
  const sessions = await aiService.getAiSessions(req.user.id);
  res.status(200).json({ sessions });
});

export const getAiSessionById = catchAsync(async (req, res) => {
  const session = await aiService.getAiSessionById(req.user.id, req.params.id);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  res.status(200).json({ session });
});

export const sendAiMessage = catchAsync(async (req, res) => {
  const { sessionId, message } = req.body;
  if (!message) return res.status(400).json({ error: 'Message is required' });
  
  const result = await aiService.sendAiMessage({ userId: req.user.id, sessionId, message });
  res.status(200).json(result);
});

export const deleteAiSession = catchAsync(async (req, res) => {
  await aiService.deleteAiSession(req.user.id, req.params.sessionId);
  res.status(200).json({ message: 'Session deleted successfully' });
});

export const deleteAiMessage = catchAsync(async (req, res) => {
  await aiService.deleteAiMessage(req.user.id, req.params.sessionId, req.params.messageId);
  res.status(200).json({ message: 'Message deleted successfully' });
});
