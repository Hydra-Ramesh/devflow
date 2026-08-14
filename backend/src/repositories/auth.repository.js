import { prisma } from '../config/prisma.js';

class AuthRepository {
  async findUserByEmail(email) {
    return await prisma.user.findUnique({ where: { email } });
  }

  async findUserById(id) {
    return await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        reputation: true,
        createdAt: true,
      },
    });
  }

  async createUser({ email, passwordHash, fullName }) {
    return await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: fullName || '',
      },
    });
  }

  async updatePassword(userId, passwordHash) {
    return await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }
}

export default new AuthRepository();
