import userRepository from '../repositories/user.repository.js';
import { redis } from '../config/redis.js';
import { uploadToCloudinary } from '../config/cloudinary.js';
import ApiError from '../utils/ApiError.js';

class UserService {
  async getUserProfile(id) {
    const cacheKey = `user:profile:${id}`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    }

    const profile = await userRepository.findUserById(id);
    if (!profile) throw new ApiError(404, 'Profile not found');

    const [questionsCount, answersCount, allQuestions] = await Promise.all([
      userRepository.countUserQuestions(id),
      userRepository.countUserAnswers(id),
      userRepository.findUserQuestions(id),
    ]);

    const badges = this._calculateBadges(profile.reputation, questionsCount, answersCount);
    
    const recentQuestions = allQuestions.slice(0, 5);

    const enrichQuestions = (questions) => questions.map(q => ({
      ...q,
      author: {
        full_name: q.author.fullName,
        avatar_url: q.author.avatarUrl,
        reputation: q.author.reputation,
      }
    }));

    const responseData = {
      profile: {
        ...profile,
        badges,
        stats: { questions: questionsCount || 0, answers: answersCount || 0 }
      },
      recentQuestions: enrichQuestions(recentQuestions),
      allQuestions: enrichQuestions(allQuestions)
    };

    if (redis) {
      await redis.setex(cacheKey, 300, JSON.stringify(responseData));
    }

    return responseData;
  }

  async updateProfile(userId, body, file) {
    let avatarUrl = undefined;
    if (file) {
      const uploadResult = await uploadToCloudinary(file.buffer);
      avatarUrl = uploadResult.secure_url;
    }

    const dataToUpdate = {
      ...(body.fullName && { fullName: body.fullName }),
      ...(body.designation !== undefined && { designation: body.designation }),
      ...(body.company !== undefined && { company: body.company }),
      ...(body.linkedinUrl !== undefined && { linkedinUrl: body.linkedinUrl }),
      ...(body.githubUrl !== undefined && { githubUrl: body.githubUrl }),
      ...(body.portfolioUrl !== undefined && { portfolioUrl: body.portfolioUrl }),
      ...(avatarUrl && { avatarUrl }),
    };

    const updatedUser = await userRepository.updateUser(userId, dataToUpdate);

    if (redis) {
      await redis.del(`user:profile:${userId}`);
      await redis.del(`auth:user:${userId}`);
    }

    const { embeddingQueue } = await import('../workers/embedding.worker.js');
    embeddingQueue.add('index-user', {
      type: 'index-user',
      payload: updatedUser
    });

    return updatedUser;
  }

  async toggleBookmark(userId, questionId) {
    if (!questionId) throw new ApiError(400, 'Question ID is required');

    const existingBookmark = await userRepository.findBookmark(userId, questionId);

    if (existingBookmark) {
      await userRepository.deleteBookmark(existingBookmark.id);
      if (redis) await redis.del(`user:bookmarks:${userId}`);
      return { message: 'Bookmark removed', bookmarked: false };
    } else {
      await userRepository.createBookmark(userId, questionId);
      if (redis) await redis.del(`user:bookmarks:${userId}`);
      return { message: 'Bookmark added', bookmarked: true };
    }
  }

  async getUserBookmarks(userId) {
    const cacheKey = `user:bookmarks:${userId}`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    }

    const bookmarks = await userRepository.findUserBookmarks(userId);
    const questions = bookmarks.map(b => b.question).filter(Boolean);

    const enrichedQuestions = questions.map(q => ({
      ...q,
      author: {
        full_name: q.author?.fullName,
        avatar_url: q.author?.avatarUrl,
        reputation: q.author?.reputation,
      }
    }));

    const responseData = { bookmarks: enrichedQuestions };

    if (redis) {
      await redis.setex(cacheKey, 300, JSON.stringify(responseData));
    }

    return responseData;
  }

  _calculateBadges(reputation, qCount, aCount) {
    const badges = [];
    if (reputation >= 100) badges.push({ name: 'Rising Star', icon: '🌟', description: 'Earned 100 reputation' });
    if (reputation >= 1000) badges.push({ name: 'Established', icon: '🏆', description: 'Earned 1,000 reputation' });
    if (qCount >= 5) badges.push({ name: 'Curious', icon: '🤔', description: 'Asked 5 questions' });
    if (aCount >= 10) badges.push({ name: 'Helpful', icon: '🤝', description: 'Answered 10 questions' });
    if (badges.length === 0) badges.push({ name: 'Newcomer', icon: '👋', description: 'Joined the community' });
    return badges;
  }

  async getLeaderboard(page = 1, limit = 50) {
    const skip = (page - 1) * limit;
    
    const cacheKey = `leaderboard:page:${page}:limit:${limit}`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    }

    const users = await userRepository.getLeaderboard(skip, limit);
    
    const enrichedUsers = users.map(u => ({
      ...u,
      badges: this._calculateBadges(u.reputation, u._count.questions, u._count.answers)
    }));

    if (redis) {
      await redis.setex(cacheKey, 300, JSON.stringify(enrichedUsers));
    }

    return enrichedUsers;
  }

  async getUsers(q = '', page = 1, limit = 50) {
    const skip = (page - 1) * limit;
    
    // We won't cache search results as strictly, maybe 60s
    const cacheKey = `users:q:${q}:page:${page}:limit:${limit}`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    }

    const { users, total } = await userRepository.findUsers(q, skip, limit);
    
    const enrichedUsers = users.map(u => ({
      ...u,
      badges: this._calculateBadges(u.reputation, u._count?.questions || 0, u._count?.answers || 0)
    }));

    const responseData = {
      users: enrichedUsers,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    };

    if (redis) {
      await redis.setex(cacheKey, 60, JSON.stringify(responseData));
    }

    return responseData;
  }

  async getMatchmaking(userId) {
    // 1. Get user's tags
    const userQuestions = await Question.find({ authorId: userId }).select('tags').lean();
    const userArticles = await Article.find({ authorId: userId }).select('tags').lean();
    
    const tagCounts = {};
    const addTags = (items) => {
      items.forEach(item => {
        (item.tags || []).forEach(tag => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
      });
    };
    addTags(userQuestions);
    addTags(userArticles);

    const userTags = Object.keys(tagCounts);
    if (userTags.length === 0) return { matches: [], userTags: [] };

    // 2. Fetch company articles
    const companyArticles = await Article.find({ 
      status: 'PUBLISHED', 
      isAiGenerated: true, 
      companySource: { $exists: true, $ne: null } 
    }).select('title tags companySource').lean();

    // 3. Score companies
    const companyScores = {};
    companyArticles.forEach(art => {
      const company = art.companySource;
      if (!companyScores[company]) {
        companyScores[company] = { company, score: 0, matchingTags: new Set(), articles: [] };
      }
      
      let matched = false;
      (art.tags || []).forEach(tag => {
        if (userTags.includes(tag)) {
          companyScores[company].score += tagCounts[tag];
          companyScores[company].matchingTags.add(tag);
          matched = true;
        }
      });
      
      if (matched) {
        companyScores[company].articles.push({ id: art._id.toString(), title: art.title });
      }
    });

    const matches = Object.values(companyScores)
      .filter(c => c.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(c => ({
        ...c,
        matchingTags: Array.from(c.matchingTags)
      }))
      .slice(0, 10); // Top 10 matches

    return { userTags, matches };
  }
}

export default new UserService();
