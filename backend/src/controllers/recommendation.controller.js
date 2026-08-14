import * as recommendationService from '../services/recommendation.service.js';

export const getSimilarArticles = async (req, res, next) => {
  try {
    const { articleId } = req.params;
    const articles = await recommendationService.getSimilarContent(articleId);
    res.json({ articles });
  } catch (error) {
    next(error);
  }
};

export const getForYouFeed = async (req, res, next) => {
  try {
    const userId = req.user ? req.user.id : null;
    const articles = await recommendationService.getForYouFeed(userId);
    res.json({ articles });
  } catch (error) {
    next(error);
  }
};

export const getMixedFeed = async (req, res, next) => {
  try {
    const userId = req.user ? req.user.id : null;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const data = await recommendationService.getMixedForYouFeed(userId, page, limit);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const generateLearningPath = async (req, res, next) => {
  try {
    const { articleId } = req.params;
    const learningPath = await recommendationService.generateLearningPath(articleId);
    res.json({ learningPath });
  } catch (error) {
    next(error);
  }
};
