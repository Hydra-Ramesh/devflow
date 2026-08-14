import qdrantService from './qdrant.service.js';
import Article from '../models/Article.js';
import Question from '../models/Question.js';
import { prisma } from '../config/prisma.js';
import { Groq } from 'groq-sdk';
import ApiKeyManager from '../utils/ApiKeyManager.js';

const groqKeys = process.env.GROQ_API_KEYS || process.env.GROQ_API_KEY || '';
const groqKeyManager = new ApiKeyManager(groqKeys);

function objectIdToUuid(objectIdStr) {
  const hex = (objectIdStr || '').toString().padEnd(32, '0');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20,32)}`;
}

export const getSimilarContent = async (articleId) => {
  const article = await Article.findById(articleId).lean();
  if (!article) return [];
  
  let similarArticles = [];
  
  if (article.tags && article.tags.length > 0) {
    similarArticles = await Article.find({
      _id: { $ne: article._id },
      tags: { $in: article.tags },
      status: 'PUBLISHED'
    }).limit(30).lean();
    
    similarArticles.sort((a, b) => {
      const aOverlap = a.tags.filter(t => article.tags.includes(t)).length;
      const bOverlap = b.tags.filter(t => article.tags.includes(t)).length;
      if (aOverlap !== bOverlap) return bOverlap - aOverlap;
      return (b.viewCount || 0) - (a.viewCount || 0);
    });
    
    similarArticles = similarArticles.slice(0, 4);
  } else {
    similarArticles = await Article.find({
      _id: { $ne: article._id },
      status: 'PUBLISHED'
    }).sort({ createdAt: -1 }).limit(4).lean();
  }
  
  return similarArticles.map(a => ({ ...a, id: a._id.toString() }));
};

export const getUserTopTags = async (userId) => {
  const tagWeights = {};
  if (!userId) return tagWeights;

  const addTags = (tags, weight) => {
    if (Array.isArray(tags)) {
      tags.forEach(t => {
        const tag = t.toLowerCase().trim();
        tagWeights[tag] = (tagWeights[tag] || 0) + weight;
      });
    }
  };

  try {
    const upvotedQuestionsVotes = await prisma.vote.findMany({
      where: { userId, value: 1, questionId: { not: null } },
      select: { questionId: true },
      take: 50
    });
    const bookmarks = await prisma.bookmark.findMany({
      where: { userId },
      select: { questionId: true },
      take: 50
    });
    const authoredQuestions = await Question.find({ authorId: userId })
      .select('tags')
      .limit(10)
      .lean();
    
    const questionIds = [
      ...upvotedQuestionsVotes.map(v => v.questionId),
      ...bookmarks.map(b => b.questionId)
    ];
    
    const questions = await Question.find({ _id: { $in: questionIds } })
      .select('tags')
      .lean();

    const upvotedArticlesVotes = await prisma.vote.findMany({
      where: { userId, value: 1, articleId: { not: null } },
      select: { articleId: true },
      take: 50
    });
    
    const articleIds = upvotedArticlesVotes.map(v => v.articleId);
    const articles = await Article.find({ _id: { $in: articleIds } }).select('tags').lean();

    questions.forEach(q => addTags(q.tags, 1));
    authoredQuestions.forEach(q => addTags(q.tags, 2));
    articles.forEach(a => addTags(a.tags, 1));
  } catch (err) {
    console.error('Error calculating tag weights:', err);
  }
  
  return tagWeights;
};

export const getMixedForYouFeed = async (userId, page = 1, limit = 20) => {
  const tagWeights = await getUserTopTags(userId);
  const skip = (page - 1) * limit;
  
  const recentQuestions = await Question.find({})
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  
  const recentArticles = await Article.find({ status: 'PUBLISHED' })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
    
  const authorIds = [
    ...new Set([
      ...recentArticles.map(a => a.authorId),
      ...recentQuestions.map(q => q.authorId)
    ])
  ];
  const authors = await prisma.user.findMany({
    where: { id: { in: authorIds } },
    select: { id: true, fullName: true, avatarUrl: true, designation: true, reputation: true }
  });
  const authorMap = {};
  authors.forEach(a => authorMap[a.id] = a);

  const now = new Date();
  const scoreItem = (item) => {
    let score = 0;
    // Tag match
    if (Array.isArray(item.tags)) {
      item.tags.forEach(t => {
        const tag = t.toLowerCase().trim();
        if (tagWeights[tag]) score += tagWeights[tag] * 10;
      });
    }
    // Popularity
    score += (item.viewCount || 0) * 0.1;
    // Recency decay (7 day half-life)
    const ageDays = (now - new Date(item.createdAt || item.created_at || now)) / (1000 * 60 * 60 * 24);
    const decay = Math.pow(0.5, Math.max(0, ageDays) / 7);
    return (score + 1) * decay; // +1 to ensure non-zero base score
  };

  const scoredItems = [];
  
  recentQuestions.forEach(q => {
    scoredItems.push({
      itemType: 'QUESTION',
      score: scoreItem(q),
      item: { 
        ...q, 
        id: q._id.toString(),
        created_at: q.createdAt,
        author: authorMap[q.authorId] ? {
          full_name: authorMap[q.authorId].fullName,
          avatar_url: authorMap[q.authorId].avatarUrl,
          reputation: authorMap[q.authorId].reputation
        } : null
      }
    });
  });
  
  recentArticles.forEach(a => {
    scoredItems.push({
      itemType: a.isAiGenerated ? 'COMPANY_ARTICLE' : 'ARTICLE',
      score: scoreItem(a),
      item: { ...a, id: a._id.toString(), author: authorMap[a.authorId] || null }
    });
  });
  
  scoredItems.sort((a, b) => b.score - a.score);
  
  const total = scoredItems.length;
  const paginated = scoredItems.slice(skip, skip + limit);
  
  return {
    feed: paginated,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + limit < total
    }
  };
};

export const getForYouFeed = async (userId) => {
  // Legacy method for Articles only page, if needed.
  // We can just use the unified feed and filter by ARTICLE.
  const feedData = await getMixedForYouFeed(userId, 1, 50);
  return feedData.feed
    .filter(f => f.itemType === 'ARTICLE')
    .slice(0, 10)
    .map(f => f.item);
};

export const generateLearningPath = async (articleId) => {
  const sourceArticle = await Article.findById(articleId).lean();
  if (!sourceArticle) throw new Error('Article not found');
  
  let similarArticles = [];
  try {
    const qdrantId = objectIdToUuid(articleId);
    await qdrantService.initialize();
    const results = await qdrantService.client.recommend(qdrantService.collectionName, {
      positive: [qdrantId],
      limit: 5,
      with_payload: true,
      filter: {
        must: [{ key: "type", match: { value: "ARTICLE" } }]
      }
    });

    const ids = results.map(r => r.payload.entityId);
    similarArticles = await Article.find({ _id: { $in: ids } }).lean();
  } catch (err) {
    console.error('Qdrant recommend failed in generateLearningPath, falling back to Mongo:', err.message);
    // Fallback: match tags if present, or just get latest articles
    if (sourceArticle.tags && sourceArticle.tags.length > 0) {
      similarArticles = await Article.find({
        _id: { $ne: sourceArticle._id },
        tags: { $in: sourceArticle.tags },
        status: 'PUBLISHED'
      }).limit(5).lean();
    }
    if (similarArticles.length === 0) {
      similarArticles = await Article.find({
        _id: { $ne: sourceArticle._id },
        status: 'PUBLISHED'
      }).sort({ createdAt: -1 }).limit(5).lean();
    }
  }
  
  let context = `Source Topic: ${sourceArticle.title}\nSource Tags: ${sourceArticle.tags?.join(',')}\n\nAvailable Articles:\n`;
  similarArticles.forEach((a, index) => {
    context += `[Article ${index+1}] ID: ${a._id.toString()} | Title: ${a.title} | Tags: ${a.tags?.join(',')}\n`;
  });

  const apiKey = groqKeyManager.getNextKey();
  if (!apiKey) throw new Error('No Groq API keys available');
  const groq = new Groq({ apiKey });

  const prompt = `You are an expert AI curriculum designer. 
Given a Source Topic and a list of Available Articles, construct a structured "Learning Path" (a mini-course).
Order the articles in a logical progression (e.g., beginner to advanced).
Provide a catchy title for the learning path, a short description, and an ordered list of steps. 
For each step, explain WHY the user should read it, and provide the exact ID of the article to link to.

${context}

Return the output in purely JSON format matching this schema:
{
  "title": "Path Title",
  "description": "Path Description",
  "steps": [
    {
      "articleId": "id string",
      "articleTitle": "title",
      "rationale": "why read this?"
    }
  ]
}`;

  const completion = await groq.chat.completions.create({
    messages: [{ role: 'user', content: prompt }],
    model: 'llama-3.1-8b-instant',
    response_format: { type: "json_object" },
    temperature: 0.2,
  });

  let pathData = JSON.parse(completion.choices[0]?.message?.content || '{}');
  if (pathData.learningPath) {
    pathData = pathData.learningPath;
  }
  return pathData;
};
