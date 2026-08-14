import 'dotenv/config';
import { faker } from '@faker-js/faker';
import { prisma } from '../src/config/prisma.js';
import bcrypt from 'bcrypt';

async function seedUsers() {
  console.log('Connecting to Postgres Database...');
  
  const users = [];
  const roles = ['USER', 'USER', 'USER', 'USER', 'USER', 'USER', 'USER', 'USER', 'USER', 'ADMIN'];
  const designations = ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'DevOps Engineer', 'Product Manager', 'Designer', 'Student'];

  const passwordHash = await bcrypt.hash('password123', 10);

  console.log('Generating 50 users...');
  
  for (let i = 0; i < 50; i++) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    
    users.push({
      email: faker.internet.email({ firstName, lastName }).toLowerCase(),
      passwordHash,
      fullName: `${firstName} ${lastName}`,
      avatarUrl: `https://ui-avatars.com/api/?name=${firstName}+${lastName}&background=random`,
      designation: faker.helpers.arrayElement(designations),
      company: faker.company.name(),
      linkedinUrl: `https://linkedin.com/in/${firstName.toLowerCase()}`,
      githubUrl: `https://github.com/${firstName.toLowerCase()}`,
      portfolioUrl: faker.internet.url(),
      reputation: faker.number.int({ min: 10, max: 5000 }),
      role: faker.helpers.arrayElement(roles)
    });
  }

  // Insert into Postgres
  console.log('Inserting into database...');
  await prisma.user.createMany({
    data: users,
    skipDuplicates: true
  });
  
  console.log('Successfully seeded 50 users into Postgres.');

  await prisma.$disconnect();
  console.log('Seeding complete.');
}

seedUsers().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
