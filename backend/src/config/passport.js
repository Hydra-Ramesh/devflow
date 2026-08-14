import 'dotenv/config';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as GitHubStrategy } from 'passport-github2';
import { prisma } from './prisma.js';
import { emailQueue } from '../workers/email.worker.js';

// Serialize user (not heavily used since we use JWT, but required by passport)
passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await prisma.user.findUnique({ where: { id } });
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Google Strategy
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID || 'your_google_client_id',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'your_google_client_secret',
      callbackURL: 'http://localhost:5000/api/v1/auth/google/callback',
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails[0].value;

        // Check if user already exists
        let user = await prisma.user.findFirst({
          where: {
            OR: [
              { googleId: profile.id },
              { email: email }
            ]
          }
        });

        if (user) {
          // If user exists by email but doesn't have googleId linked, link it
          if (!user.googleId) {
            user = await prisma.user.update({
              where: { id: user.id },
              data: { googleId: profile.id, avatarUrl: profile.photos[0]?.value || user.avatarUrl }
            });
          }
          return done(null, user);
        }

        user = await prisma.user.create({
          data: {
            email: email,
            googleId: profile.id,
            fullName: profile.displayName,
            avatarUrl: profile.photos[0]?.value,
            passwordHash: null, // No password for OAuth users
          }
        });

        // Send welcome email
        emailQueue.add('welcome-email', {
          type: 'welcome',
          payload: { email: user.email, name: user.fullName }
        });

        return done(null, user);
      } catch (error) {
        return done(error, null);
      }
    }
  )
);

// GitHub Strategy
passport.use(
  new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID || 'your_github_client_id',
      clientSecret: process.env.GITHUB_CLIENT_SECRET || 'your_github_client_secret',
      callbackURL: 'http://localhost:5000/api/v1/auth/github/callback',
      scope: ['user:email'],
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // GitHub might not provide a public email in profile.emails if it's private
        let email = profile.emails && profile.emails.length > 0 ? profile.emails[0].value : null;

        if (!email) {
            email = `${profile.username}@github.com`; 
        }

        let user = await prisma.user.findFirst({
          where: {
            OR: [
              { githubId: profile.id },
              { email: email }
            ]
          }
        });

        if (user) {
          if (!user.githubId) {
            user = await prisma.user.update({
              where: { id: user.id },
              data: { githubId: profile.id, avatarUrl: profile.photos[0]?.value || user.avatarUrl }
            });
          }
          return done(null, user);
        }

        user = await prisma.user.create({
          data: {
            email: email,
            githubId: profile.id,
            fullName: profile.displayName || profile.username,
            avatarUrl: profile.photos[0]?.value,
            passwordHash: null,
          }
        });

        emailQueue.add('welcome-email', {
          type: 'welcome',
          payload: { email: user.email, name: user.fullName }
        });

        return done(null, user);
      } catch (error) {
        return done(error, null);
      }
    }
  )
);

export default passport;
