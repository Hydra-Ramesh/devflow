import questionService from '../services/question.service.js';
import catchAsync from '../utils/catchAsync.js';

export const createQuestion = catchAsync(async (req, res) => {
  const { title, content, tags } = req.body;
  const authorId = req.user.id;

  const normalizedTags = Array.isArray(tags) 
    ? [...new Set(tags.map(t => t.toLowerCase().trim()).filter(Boolean))] 
    : [];

  const question = await questionService.createQuestion({
    title,
    content,
    tags: normalizedTags,
    authorId
  });

  res.status(201).json({
    message: 'Question created successfully',
    question
  });
});

export const updateQuestion = catchAsync(async (req, res) => {
  const { title, content, tags } = req.body;
  const data = {};
  if (title) data.title = title;
  if (content) data.content = content;
  if (tags !== undefined) {
    data.tags = Array.isArray(tags) 
      ? [...new Set(tags.map(t => t.toLowerCase().trim()).filter(Boolean))] 
      : [];
  }

  const question = await questionService.updateQuestion(req.params.id, req.user.id, data);
  res.status(200).json({ message: 'Question updated successfully', question });
});

export const deleteQuestion = catchAsync(async (req, res) => {
  await questionService.deleteQuestion(req.params.id, req.user.id);
  res.status(200).json({ message: 'Question deleted successfully' });
});

export const getQuestions = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  
  const responseData = await questionService.getQuestions({ page, limit });
  res.status(200).json(responseData);
});

export const getQuestionById = catchAsync(async (req, res) => {
  const { id } = req.params;
  
  const responseData = await questionService.getQuestionById(id);
  res.status(200).json(responseData);
});

export const searchQuestions = catchAsync(async (req, res) => {
  const { q } = req.query;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;

  if (!q) {
    return res.status(200).json({ questions: [], pagination: { hasMore: false } });
  }

  const responseData = await questionService.getQuestions({ q, page, limit });
  res.status(200).json(responseData);
});
