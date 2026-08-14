import { prisma } from '../config/prisma.js';
import Article from '../models/Article.js';
import Question from '../models/Question.js';
import { redis } from '../config/redis.js';
import { embeddingQueue } from '../workers/embedding.worker.js';
import { articleQueue } from '../workers/article.worker.js';
import ApiError from '../utils/ApiError.js';
import { processContentImages, cleanupDeletedImages } from '../utils/imageUtils.js';

export const createArticle = async (data) => {
  // Process local images to Cloudinary before saving
  if (data.content) {
    data.content = await processContentImages(data.content);
  }

  const article = new Article(data);
  await article.save();
  return article.toObject();
};

export const updateArticle = async (id, userId, data) => {
  const article = await Article.findById(id);
  if (!article) throw new ApiError(404, 'Article not found');
  if (article.authorId !== userId) throw new ApiError(403, 'Unauthorized to edit this article');

  if (data.content) {
    // Cleanup any deleted Cloudinary images by comparing old and new content
    await cleanupDeletedImages(article.content, data.content);
    // Process any newly added local images
    data.content = await processContentImages(data.content);
  }

  const updatedArticle = await Article.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
  updatedArticle.id = updatedArticle._id.toString();

  if (redis) {
    await redis.del(`article:${id}`);
    await redis.keys('articles:published:*').then(async (keys) => {
      if (keys.length > 0) await redis.del(...keys);
    });
  }

  // Update embeddings in background if published
  if (updatedArticle.status === 'PUBLISHED') {
    embeddingQueue.add('index-article', {
      type: 'index-article',
      payload: updatedArticle
    });
  }

  return updatedArticle;
};

export const getPublishedArticles = async (skip = 0, take = 20, filter = 'newest', q = '', userId = null) => {
  const whereClause = { status: 'PUBLISHED' };
  
  // Exclude AI generated for main feed
  whereClause.isCompanyBlog = { $ne: true };

  if (q) {
    whereClause.$text = { $search: q };
  }

  let sort = { createdAt: -1 };
  if (filter === 'frequent') {
    sort = { viewCount: -1 };
  }

  let articles = await Article.find(whereClause)
    .sort(sort)
    .skip(skip)
    .limit(take)
    .lean();

  if (filter === 'foryou' && userId) {
    const { getUserTopTags } = await import('./recommendation.service.js');
    const tagWeights = await getUserTopTags(userId);
    const now = new Date();
    
    articles.forEach(a => {
      let score = 0;
      a.tags?.forEach(tag => {
        if (tagWeights[tag]) score += tagWeights[tag];
      });
      score += (a.viewCount || 0) * 0.05;
      const ageDays = (now - new Date(a.createdAt)) / (1000 * 60 * 60 * 24);
      const timeDecay = Math.pow(0.5, ageDays / 7);
      a._score = score * timeDecay;
    });
    
    articles.sort((a, b) => b._score - a._score);
  }

  const authorIds = [...new Set(articles.map(a => a.authorId))];
  const authors = await prisma.user.findMany({
    where: { id: { in: authorIds } },
    select: { id: true, fullName: true, avatarUrl: true, designation: true }
  });
  
  const authorMap = authors.reduce((acc, user) => {
    acc[user.id] = user;
    return acc;
  }, {});

  const responseData = articles.map(a => ({
    ...a,
    id: a._id.toString(),
    author: authorMap[a.authorId] || null
  }));

  return responseData;
};

export const getCompanyArticles = async (skip = 0, take = 50, filter = 'newest', q = '', userId = null) => {
  const whereClause = { 
    status: 'PUBLISHED', 
    isAiGenerated: true, 
    companySource: { $exists: true, $ne: null } 
  };

  if (q) {
    whereClause.$text = { $search: q };
  }

  let sort = { createdAt: -1 };
  if (filter === 'frequent') {
    sort = { viewCount: -1 };
  }

  let articles = await Article.find(whereClause)
    .sort(sort)
    .skip(skip)
    .limit(take)
    .lean();

  if (filter === 'foryou' && userId) {
    const { getUserTopTags } = await import('./recommendation.service.js');
    const tagWeights = await getUserTopTags(userId);
    const now = new Date();
    
    articles.forEach(a => {
      let score = 0;
      a.tags?.forEach(tag => {
        if (tagWeights[tag]) score += tagWeights[tag];
      });
      score += (a.viewCount || 0) * 0.05;
      const ageDays = (now - new Date(a.createdAt)) / (1000 * 60 * 60 * 24);
      const timeDecay = Math.pow(0.5, ageDays / 7);
      a._score = score * timeDecay;
    });
    
    articles.sort((a, b) => b._score - a._score);
  }

  return articles.map(a => ({
    ...a,
    id: a._id.toString()
  }));
};

export const getArticleById = async (id) => {
  const cacheKey = `article:${id}`;
  if (redis) {
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);
  }

  const article = await Article.findById(id).lean();
  if (!article) return null;
  
  article.id = article._id.toString();
  article.author = await prisma.user.findUnique({
    where: { id: article.authorId },
    select: { id: true, fullName: true, avatarUrl: true, designation: true, company: true }
  });

  if (redis) {
    await redis.setex(cacheKey, 300, JSON.stringify(article));
  }

  return article;
};

export const incrementViewCount = async (id) => {
  await articleQueue.add('increment-view', {
    action: 'increment-view',
    payload: { articleId: id }
  });
  return { message: 'View queued' };
};

// Admin Moderation Methods
export const getPendingArticles = async () => {
  const articles = await Article.find({ status: 'PENDING' })
    .sort({ createdAt: 1 })
    .lean();

  const authorIds = [...new Set(articles.map(a => a.authorId))];
  const authors = await prisma.user.findMany({
    where: { id: { in: authorIds } },
    select: { id: true, fullName: true, email: true }
  });
  
  const authorMap = authors.reduce((acc, user) => {
    acc[user.id] = user;
    return acc;
  }, {});

  return articles.map(a => ({
    ...a,
    id: a._id.toString(),
    author: authorMap[a.authorId] || null
  }));
};

export const updateArticleStatus = async (id, status) => {
  const updatedArticle = await Article.findByIdAndUpdate(id, { status }, { new: true }).lean();
  updatedArticle.id = updatedArticle._id.toString();

  if (status === 'PUBLISHED') {
    // Add job to BullMQ queue instead of executing synchronously
    await embeddingQueue.add('index-article', {
      type: 'index-article',
      payload: updatedArticle
    });
    
    // Invalidate list caches
    if (redis) {
      await redis.keys('articles:published:*').then(async (keys) => {
        if (keys.length > 0) await redis.del(...keys);
      });
      await redis.del('admin:stats');
    }
  }

  return updatedArticle;
};

export const getAllArticles = async () => {
  const articles = await Article.find().sort({ createdAt: -1 }).lean();
  
  const authorIds = [...new Set(articles.map(a => a.authorId))];
  const authors = await prisma.user.findMany({
    where: { id: { in: authorIds } },
    select: { id: true, fullName: true, email: true }
  });
  
  const authorMap = authors.reduce((acc, user) => {
    acc[user.id] = user;
    return acc;
  }, {});

  return articles.map(a => ({
    ...a,
    id: a._id.toString(),
    author: authorMap[a.authorId] || null
  }));
};

export const deleteArticle = async (id) => {
  const deletedArticle = await Article.findByIdAndDelete(id).lean();
  
  if (deletedArticle && redis) {
    await redis.del(`article:${id}`);
    await redis.keys('articles:published:*').then(async (keys) => {
      if (keys.length > 0) await redis.del(...keys);
    });
    await redis.del('admin:stats');
  }
  
  return deletedArticle;
};

export const getAdminStats = async () => {
  const cacheKey = 'admin:stats';
  if (redis) {
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);
  }

  const usersCount = await prisma.user.count();
  const articlesCount = await Article.countDocuments();
  const questionsCount = await Question.countDocuments();
  const pendingArticles = await Article.countDocuments({ status: 'PENDING' });
  
  const responseData = { usersCount, articlesCount, questionsCount, pendingArticles };

  if (redis) {
    await redis.setex(cacheKey, 300, JSON.stringify(responseData));
  }

  return responseData;
};

export const voteOnArticle = async (articleId, userId, value) => {
  const article = await Article.findById(articleId);
  if (!article) throw new ApiError(404, 'Article not found');

  const existingVote = await prisma.vote.findFirst({
    where: {
      userId,
      articleId
    }
  });

  let upvotesChange = 0;
  let downvotesChange = 0;
  let userVote = 0;

  if (existingVote) {
    if (existingVote.value === value) {
      // Toggle off
      await prisma.vote.delete({ where: { id: existingVote.id } });
      if (value === 1) upvotesChange = -1;
      else downvotesChange = -1;
      userVote = 0;
    } else {
      // Change vote
      await prisma.vote.update({
        where: { id: existingVote.id },
        data: { value }
      });
      if (value === 1) { upvotesChange = 1; downvotesChange = -1; }
      else { upvotesChange = -1; downvotesChange = 1; }
      userVote = value;
    }
  } else {
    // New vote
    await prisma.vote.create({
      data: {
        userId,
        articleId,
        value
      }
    });
    if (value === 1) upvotesChange = 1;
    else downvotesChange = 1;
    userVote = value;
  }

  const updatedArticle = await Article.findByIdAndUpdate(
    articleId,
    { $inc: { upvotes: upvotesChange, downvotes: downvotesChange } },
    { new: true }
  ).lean();
  updatedArticle.id = updatedArticle._id.toString();

  if (redis) {
    await redis.del(`article:${articleId}`);
    // Optimization: Do NOT invalidate global 'articles:published:*' feeds on every vote.
    // The feed will eventually update when its short cache (60s) expires, 
    // avoiding massive database load from cache misses.
  }

  // TODO: Add notification logic if desired

  return { upvotes: updatedArticle.upvotes, downvotes: updatedArticle.downvotes, userVote };
};

export const getMyVotes = async (userId) => {
  const votes = await prisma.vote.findMany({
    where: { userId }
  });
  
  const voteMap = {};
  votes.forEach(v => {
    voteMap[v.articleId] = v.value;
  });
  
  return voteMap;
};
