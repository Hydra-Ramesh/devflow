import * as articleService from '../services/article.service.js';

export const createArticle = async (req, res, next) => {
  try {
    const { title, content, tags } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    const normalizedTags = Array.isArray(tags) 
      ? [...new Set(tags.map(t => t.toLowerCase().trim()).filter(Boolean))] 
      : [];

    const article = await articleService.createArticle({
      title,
      content,
      tags: normalizedTags,
      authorId: req.user.id,
      status: 'PENDING'
    });
    
    res.status(201).json({ article, message: 'Article submitted for review' });
  } catch (error) {
    next(error);
  }
};

export const updateArticle = async (req, res, next) => {
  try {
    const { title, content, tags } = req.body;
    
    // Only allow editing title and content
    const data = {};
    if (title) data.title = title;
    if (content) data.content = content;
    if (tags !== undefined) {
      data.tags = Array.isArray(tags) 
        ? [...new Set(tags.map(t => t.toLowerCase().trim()).filter(Boolean))] 
        : [];
    }

    const article = await articleService.updateArticle(req.params.id, req.user.id, data);
    res.json({ article, message: 'Article updated successfully' });
  } catch (error) {
    next(error);
  }
};

export const getPublishedArticles = async (req, res, next) => {
  try {
    const skip = parseInt(req.query.skip) || 0;
    const take = parseInt(req.query.take) || 20;
    const filter = req.query.filter || 'newest';
    const q = req.query.q || '';
    const userId = req.user?.id;
    
    const articles = await articleService.getPublishedArticles(skip, take, filter, q, userId);
    res.json({ articles });
  } catch (error) {
    next(error);
  }
};

export const getArticleById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const article = await articleService.getArticleById(id);
    
    if (!article) {
      return res.status(404).json({ error: 'Article not found' });
    }
    
    // Only author or admin can view pending/rejected articles
    if (article.status !== 'PUBLISHED' && (!req.user || (req.user.id !== article.authorId && req.user.role !== 'ADMIN'))) {
      return res.status(403).json({ error: 'Unauthorized to view this article' });
    }

    // Increment view count asynchronously
    articleService.incrementViewCount(id).catch(console.error);

    res.json({ article });
  } catch (error) {
    next(error);
  }
};

export const getPendingArticles = async (req, res, next) => {
  try {
    const articles = await articleService.getPendingArticles();
    res.json({ articles });
  } catch (error) {
    next(error);
  }
};

export const updateArticleStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!['PUBLISHED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const article = await articleService.updateArticleStatus(id, status);
    res.json({ article, message: `Article status updated to ${status}` });
  } catch (error) {
    next(error);
  }
};

export const getAdminStats = async (req, res, next) => {
  try {
    const stats = await articleService.getAdminStats();
    res.json({ stats });
  } catch (error) {
    next(error);
  }
};

export const getAllArticles = async (req, res, next) => {
  try {
    const articles = await articleService.getAllArticles();
    res.json({ articles });
  } catch (error) {
    next(error);
  }
};

export const deleteArticle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const article = await articleService.deleteArticle(id);
    if (!article) {
      return res.status(404).json({ error: 'Article not found' });
    }
    res.json({ message: 'Article deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const voteOnArticle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { voteType } = req.body;
    
    if (voteType !== 'upvote' && voteType !== 'downvote') {
      return res.status(400).json({ error: 'Invalid voteType' });
    }

    const value = voteType === 'upvote' ? 1 : -1;

    const result = await articleService.voteOnArticle(id, req.user.id, value);
    res.json({ message: 'Vote recorded', ...result });
  } catch (error) {
    next(error);
  }
};

export const getMyVotes = async (req, res, next) => {
  try {
    const votes = await articleService.getMyVotes(req.user.id);
    res.json({ votes });
  } catch (error) {
    next(error);
  }
};

export const getCompanyArticles = async (req, res, next) => {
  try {
    const skip = parseInt(req.query.skip) || 0;
    const take = parseInt(req.query.take) || 50;
    const articles = await articleService.getCompanyArticles(skip, take);
    res.json({ articles });
  } catch (error) {
    next(error);
  }
};
