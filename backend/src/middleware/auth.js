import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { redis } from '../config/redis.js';

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'No authorization header provided' });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Malformed authorization header' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_key');
    
    // Check if session exists in Redis
    if (decoded.sid && redis) {
      const sessionData = await redis.get(`user:${decoded.id}:session:${decoded.sid}`);
      if (!sessionData) {
        return res.status(401).json({ error: 'Session has been revoked or expired' });
      }
      
      // Update last active asynchronously
      redis.set(`user:${decoded.id}:session:${decoded.sid}`, JSON.stringify({
        ...JSON.parse(sessionData),
        lastActive: new Date().toISOString()
      }), 'KEEPTTL'); // Keep existing TTL
    }

    let user = null;
    const authCacheKey = `auth:user:${decoded.id}`;

    if (redis) {
      const cachedAuthUser = await redis.get(authCacheKey);
      if (cachedAuthUser) {
        user = JSON.parse(cachedAuthUser);
      }
    }

    if (!user) {
      user = await prisma.user.findUnique({ where: { id: decoded.id } });
      
      if (!user) {
        return res.status(401).json({ error: 'User no longer exists' });
      }

      if (redis) {
        await redis.setex(authCacheKey, 900, JSON.stringify(user)); // 15 mins cache
      }
    }

    req.user = user;
    req.sessionId = decoded.sid; // Pass sessionId down for logout
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return next();

  const token = authHeader.split(' ')[1];
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_key');
    req.user = { id: decoded.id };
    return next();
  } catch (err) {
    return next();
  }
};

// Aliasing for backward compatibility if other routes use it
export const requireAuth = authenticate;

export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied. Admin role required.' });
  }
  next();
};
