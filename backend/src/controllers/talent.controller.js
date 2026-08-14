import { prisma } from '../config/prisma.js';

export const getTalent = async (req, res) => {
  try {
    const { skills, sort = 'reputation' } = req.query;
    
    const where = { isLookingForWork: true };
    if (skills) {
      const skillsArray = skills.split(',').map(s => s.trim());
      where.preferredRoles = { hasSome: skillsArray };
    }

    const orderBy = sort === 'reputation' ? { reputation: 'desc' } : { createdAt: 'desc' };

    const talents = await prisma.user.findMany({
      where,
      orderBy,
      select: {
        id: true,
        fullName: true,
        avatarUrl: true,
        designation: true,
        company: true,
        reputation: true,
        preferredRoles: true,
        yearsOfExperience: true,
        resumeUrl: true,
        githubUrl: true,
        linkedinUrl: true,
        portfolioUrl: true
      },
      take: 50
    });
    
    res.json(talents);
  } catch (error) {
    console.error('Error fetching talent:', error);
    res.status(500).json({ error: 'Failed to fetch talent' });
  }
};

export const updateTalentStatus = async (req, res) => {
  try {
    const { isLookingForWork, preferredRoles, yearsOfExperience, resumeUrl } = req.body;
    
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        isLookingForWork,
        preferredRoles,
        yearsOfExperience: parseInt(yearsOfExperience) || 0,
        resumeUrl
      }
    });
    
    res.json(user);
  } catch (error) {
    console.error('Error updating talent status:', error);
    res.status(500).json({ error: 'Failed to update talent status' });
  }
};
