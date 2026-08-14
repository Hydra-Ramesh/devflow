import * as tagService from '../services/tag.service.js';

export const getAllTags = async (req, res, next) => {
  try {
    const tags = await tagService.getAllTags();
    res.json({ tags });
  } catch (error) {
    next(error);
  }
};
