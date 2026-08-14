import authService from '../services/auth.service.js';
import catchAsync from '../utils/catchAsync.js';

export const register = catchAsync(async (req, res) => {
  const ip = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];
  const result = await authService.register({ ...req.body, ip, userAgent });
  res.status(201).json({ message: 'User registered successfully', ...result });
});

export const login = catchAsync(async (req, res) => {
  const ip = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];
  const result = await authService.login({ ...req.body, ip, userAgent });
  res.status(200).json({ message: 'Login successful', ...result });
});

export const getMe = catchAsync(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  res.status(200).json({ user });
});

export const forgotPassword = catchAsync(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email);
  res.status(200).json(result);
});

export const resetPassword = catchAsync(async (req, res) => {
  const { id, token, password } = req.body;
  const result = await authService.resetPassword(id, token, password);
  res.status(200).json(result);
});

export const getSessions = catchAsync(async (req, res) => {
  const sessions = await authService.getSessions(req.user.id);
  res.status(200).json({ sessions });
});

export const revokeSession = catchAsync(async (req, res) => {
  const { sessionId } = req.params;
  await authService.revokeSession(req.user.id, sessionId);
  res.status(200).json({ message: 'Session revoked successfully' });
});

export const logout = catchAsync(async (req, res) => {
  if (req.sessionId) {
    await authService.revokeSession(req.user.id, req.sessionId);
  }
  res.status(200).json({ message: 'Logged out successfully' });
});
