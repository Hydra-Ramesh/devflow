import answerService from '../services/answer.service.js';
import catchAsync from '../utils/catchAsync.js';

export const createAnswer = catchAsync(async (req, res) => {
  const { question_id, content } = req.body;
  const authorId = req.user.id;

  const answer = await answerService.createAnswer({ question_id, content, authorId });

  res.status(201).json({
    message: 'Answer created successfully',
    answer
  });
});

export const getAnswersForQuestion = catchAsync(async (req, res) => {
  const { questionId } = req.params;
  const responseData = await answerService.getAnswersForQuestion(questionId);
  res.status(200).json(responseData);
});

export const acceptAnswer = catchAsync(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  
  const updatedAnswer = await answerService.acceptAnswer(id, userId);
  res.status(200).json({ message: 'Answer accepted', answer: updatedAnswer });
});
