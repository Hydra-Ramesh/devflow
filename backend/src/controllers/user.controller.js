import userService from '../services/user.service.js';
import catchAsync from '../utils/catchAsync.js';

export const getUserProfile = catchAsync(async (req, res) => {
  const { id } = req.params;
  const responseData = await userService.getUserProfile(id);
  res.status(200).json(responseData);
});

export const updateProfile = catchAsync(async (req, res) => {
  const userId = req.user.id;
  const updatedUser = await userService.updateProfile(userId, req.body, req.file);
  res.status(200).json({ message: 'Profile updated successfully', user: updatedUser });
});

export const toggleBookmark = catchAsync(async (req, res) => {
  const { questionId } = req.body;
  const userId = req.user.id;
  
  const result = await userService.toggleBookmark(userId, questionId);
  res.status(result.bookmarked ? 201 : 200).json(result);
});

export const getUserBookmarks = catchAsync(async (req, res) => {
  const userId = req.user.id;
  const responseData = await userService.getUserBookmarks(userId);
  res.status(200).json(responseData);
});

export const getLeaderboard = catchAsync(async (req, res) => {
  const { page, limit } = req.query;
  const data = await userService.getLeaderboard(
    page ? parseInt(page) : 1, 
    limit ? parseInt(limit) : 50
  );
  res.status(200).json(data);
});

export const getUsers = catchAsync(async (req, res) => {
  const { q, page, limit } = req.query;
  const data = await userService.getUsers(
    q || '',
    page ? parseInt(page) : 1,
    limit ? parseInt(limit) : 50
  );
  res.status(200).json(data);
});

export const getMatchmaking = catchAsync(async (req, res) => {
  const result = await userService.getMatchmaking(req.user.id);
  res.status(200).json(result);
});
