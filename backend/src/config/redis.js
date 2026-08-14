import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const redisUrl = process.env.REDIS_URL;

export const redis = redisUrl ? new Redis(redisUrl) : null;

if (redis) {
  redis.on('connect', () => {
    console.log('Connected to Upstash Redis');
  });

  redis.on('error', (err) => {
    console.error('Redis connection error:', err);
  });
} else {
  console.warn('Missing REDIS_URL in environment variables.');
}
