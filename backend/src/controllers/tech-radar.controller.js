import { prisma } from '../config/prisma.js';

export const getTechRadar = async (req, res) => {
  try {
    const items = await prisma.techItem.findMany();
    res.json(items);
  } catch (error) {
    console.error('Error fetching tech radar:', error);
    res.status(500).json({ error: 'Failed to fetch tech radar' });
  }
};

export const addTechItem = async (req, res) => {
  try {
    const { name, ring, quadrant, description } = req.body;
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only admins can add tech items' });
    }
    const newItem = await prisma.techItem.create({
      data: { name, ring, quadrant, description }
    });
    res.status(201).json(newItem);
  } catch (error) {
    console.error('Error adding tech item:', error);
    res.status(500).json({ error: 'Failed to add tech item' });
  }
};
