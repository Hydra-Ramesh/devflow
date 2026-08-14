import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import authRepository from '../repositories/auth.repository.js';
import ApiError from '../utils/ApiError.js';
import { emailQueue } from '../workers/email.worker.js';
import { redis } from '../config/redis.js';
import { v4 as uuidv4 } from 'uuid';
import { UAParser } from 'ua-parser-js';

export const generateToken = (userId, sessionId) => {
  return jwt.sign({ id: userId, sid: sessionId }, process.env.JWT_SECRET || 'fallback_secret_key', {
    expiresIn: '7d',
  });
};

export const createSession = async (user, ip, userAgent) => {
  const sessionId = uuidv4();
  const parser = new UAParser(userAgent);
  const result = parser.getResult();
  const os = result.os.name ? `${result.os.name} ${result.os.version || ''}` : 'Unknown OS';
  const browser = result.browser.name ? `${result.browser.name} ${result.browser.version || ''}` : 'Unknown Browser';
  const device = result.device.model ? `${result.device.vendor || ''} ${result.device.model}` : 'Desktop';
  
  const sessionData = {
    id: sessionId,
    ip: ip || 'Unknown',
    os,
    browser,
    device,
    createdAt: new Date().toISOString(),
    lastActive: new Date().toISOString()
  };

  if (redis) {
    // Expire in 7 days (604800 seconds)
    await redis.setex(`user:${user.id}:session:${sessionId}`, 604800, JSON.stringify(sessionData));
  }

  // Enqueue new login email
  if (user.email) {
    emailQueue.add('new-login-email', {
      type: 'new-login',
      payload: {
        email: user.email,
        name: user.fullName,
        device,
        os,
        browser,
        ip: sessionData.ip,
        time: new Date().toLocaleString()
      }
    });
  }

  return sessionId;
};

class AuthService {
  async register({ email, password, full_name, ip, userAgent }) {
    if (!email || !password) {
      throw new ApiError(400, 'Email and password are required');
    }

    const existingUser = await authRepository.findUserByEmail(email);
    if (existingUser) {
      throw new ApiError(400, 'User already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await authRepository.createUser({ email, passwordHash, fullName: full_name });
    const sessionId = await createSession(user, ip, userAgent);
    const token = generateToken(user.id, sessionId);

    // Enqueue Welcome Email
    emailQueue.add('welcome-email', {
      type: 'welcome',
      payload: { email: user.email, name: user.fullName }
    });

    const { embeddingQueue } = await import('../workers/embedding.worker.js');
    embeddingQueue.add('index-user', {
      type: 'index-user',
      payload: user
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
      },
      token,
    };
  }

  async login({ email, password, ip, userAgent }) {
    if (!email || !password) {
      throw new ApiError(400, 'Email and password are required');
    }

    const user = await authRepository.findUserByEmail(email);
    if (!user) {
      throw new ApiError(401, 'Invalid credentials');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid credentials');
    }

    const sessionId = await createSession(user, ip, userAgent);
    const token = generateToken(user.id, sessionId);

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        reputation: user.reputation,
      },
      token,
    };
  }

  async getMe(userId) {
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    return user;
  }

  async forgotPassword(email) {
    const user = await authRepository.findUserByEmail(email);
    if (!user) {
      // Do not reveal whether user exists for security reasons
      return { message: 'If the email exists, a reset link will be sent.' };
    }

    // Generate a stateless JWT that combines secret with user's current password hash.
    // If the password is changed, this token automatically becomes invalid.
    const secret = (process.env.JWT_SECRET || 'fallback_secret_key') + user.passwordHash;
    const token = jwt.sign({ email: user.email, id: user.id }, secret, { expiresIn: '15m' });
    
    // For local development frontend runs on 5174 usually, let's use the origin of the request or standard localhost
    const resetLink = `http://localhost:5174/reset-password?token=${token}&id=${user.id}`;
    
    // Enqueue Password Reset Email
    emailQueue.add('password-reset-email', {
      type: 'password-reset',
      payload: { email: user.email, resetLink }
    });
    
    return { message: 'If the email exists, a reset link will be sent.' };
  }

  async resetPassword(userId, token, newPassword) {
    if (!userId || !token || !newPassword) {
      throw new ApiError(400, 'User ID, token, and new password are required');
    }

    // We need to fetch the full user from DB by id.
    // AuthRepository.findUserById currently returns only a subset of fields without passwordHash.
    // So we will fetch the user by email if we can get it, or we add a new method.
    // Let's add findFullUserById to authRepository if needed, or we can use Prisma directly here for simplicity,
    // but better to use the repository. Let's use Prisma directly here since we imported it in repository, wait,
    // we don't have Prisma in service. Let's add the method to repository or use a workaround.
    const userWithoutHash = await authRepository.findUserById(userId);
    if (!userWithoutHash) {
      throw new ApiError(400, 'Invalid or expired token');
    }

    const fullUser = await authRepository.findUserByEmail(userWithoutHash.email);
    if (!fullUser) {
      throw new ApiError(400, 'Invalid or expired token');
    }

    const secret = (process.env.JWT_SECRET || 'fallback_secret_key') + fullUser.passwordHash;
    
    try {
      jwt.verify(token, secret);
    } catch (err) {
      throw new ApiError(400, 'Invalid or expired token');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await authRepository.updatePassword(userId, passwordHash);

    return { message: 'Password reset successful' };
  }

  async getSessions(userId) {
    if (!redis) return [];
    const keys = await redis.keys(`user:${userId}:session:*`);
    if (keys.length === 0) return [];
    
    const sessionsData = await redis.mget(...keys);
    return sessionsData.map(data => JSON.parse(data)).sort((a, b) => new Date(b.lastActive) - new Date(a.lastActive));
  }

  async revokeSession(userId, sessionId) {
    if (!redis) return;
    await redis.del(`user:${userId}:session:${sessionId}`);
  }
}

export default new AuthService();
