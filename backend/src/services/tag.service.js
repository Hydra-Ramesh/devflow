import Question from '../models/Question.js';
import Article from '../models/Article.js';
import { redis } from '../config/redis.js';

export const getAllTags = async () => {
  const cacheKey = 'tags:all';
  if (redis) {
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);
  }

  // Aggregate tags from Questions
  const questionTags = await Question.aggregate([
    { $unwind: "$tags" },
    { $group: { _id: "$tags", count: { $sum: 1 } } }
  ]);

  // Aggregate tags from Articles
  const articleTags = await Article.aggregate([
    { $match: { status: 'PUBLISHED' } },
    { $unwind: "$tags" },
    { $group: { _id: "$tags", count: { $sum: 1 } } }
  ]);

  // Combine counts
  const tagMap = new Map();

  for (const { _id, count } of questionTags) {
    if (_id) {
      const normalizedTag = _id.toLowerCase();
      tagMap.set(normalizedTag, { 
        name: normalizedTag, 
        count: count, 
        questionCount: count, 
        articleCount: 0 
      });
    }
  }

  for (const { _id, count } of articleTags) {
    if (_id) {
      const normalizedTag = _id.toLowerCase();
      const existing = tagMap.get(normalizedTag) || { 
        name: normalizedTag, 
        count: 0, 
        questionCount: 0, 
        articleCount: 0 
      };
      existing.count += count;
      existing.articleCount += count;
      tagMap.set(normalizedTag, existing);
    }
  }

  const tags = Array.from(tagMap.values())
    .sort((a, b) => b.count - a.count);

  if (redis) {
    await redis.setex(cacheKey, 600, JSON.stringify(tags)); // Cache for 10 mins
  }

  return tags;
};
