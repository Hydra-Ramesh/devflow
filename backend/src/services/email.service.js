import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
});

export const sendPasswordResetEmail = async (to, resetLink) => {
  const mailOptions = {
    from: `"DevFlow Support" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'DevFlow - Password Reset Request',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 10px;">
        <h2 style="color: #333; text-align: center;">Reset Your Password</h2>
        <p style="color: #555; line-height: 1.6;">
          Hello,
        </p>
        <p style="color: #555; line-height: 1.6;">
          You requested to reset your password for your DevFlow account. Click the button below to set a new password. 
          This link will expire in 15 minutes.
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}" style="background-color: #ec4899; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p style="color: #555; line-height: 1.6;">
          If you didn't request a password reset, you can safely ignore this email. Your account is secure.
        </p>
        <hr style="border: none; border-top: 1px solid #eaeaea; margin: 20px 0;" />
        <p style="color: #999; font-size: 12px; text-align: center;">
          © ${new Date().getFullYear()} DevFlow. All rights reserved.
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Password reset email sent to ${to}`);
  } catch (error) {
    console.error('Error sending password reset email:', error);
    throw new Error('Failed to send password reset email');
  }
};

const baseTemplate = (title, content) => `
<div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 0; background-color: #f9fafb;">
  <div style="background: linear-gradient(135deg, #ec4899 0%, #f97316 100%); padding: 30px 20px; text-align: center; border-radius: 10px 10px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 28px; font-weight: bold; letter-spacing: -0.5px;">DevFlow</h1>
  </div>
  <div style="background-color: white; padding: 40px 30px; border-radius: 0 0 10px 10px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
    <h2 style="color: #111827; font-size: 24px; margin-top: 0; margin-bottom: 20px;">${title}</h2>
    <div style="color: #4b5563; font-size: 16px; line-height: 1.6;">
      ${content}
    </div>
    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
    <p style="color: #9ca3af; font-size: 13px; text-align: center; margin: 0;">
      © ${new Date().getFullYear()} DevFlow. Keep coding, keep growing.
    </p>
  </div>
</div>
`;

export const sendWelcomeEmail = async (to, name) => {
  const content = `
    <p>Hi ${name || 'Developer'},</p>
    <p>Welcome to <strong>DevFlow</strong>! We are thrilled to have you join our community of passionate developers.</p>
    <p>Whether you're here to ask questions, share your expertise, or just learn from others, you're in the right place.</p>
    <div style="text-align: center; margin: 35px 0;">
      <a href="http://localhost:5174/" style="background-color: #111827; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
        Explore DevFlow
      </a>
    </div>
    <p>Happy coding!</p>
    <p>— The DevFlow Team</p>
  `;

  try {
    await transporter.sendMail({
      from: `"DevFlow" <${process.env.EMAIL_USER}>`,
      to,
      subject: 'Welcome to DevFlow! 🎉',
      html: baseTemplate('Welcome Aboard!', content),
    });
    console.log(`Welcome email sent to ${to}`);
  } catch (error) {
    console.error('Error sending welcome email:', error);
  }
};

export const sendAnswerNotificationEmail = async (to, name, questionTitle, link) => {
  const content = `
    <p>Hi ${name},</p>
    <p>Great news! Someone just posted a new answer to your question:</p>
    <blockquote style="border-left: 4px solid #ec4899; margin: 20px 0; padding-left: 15px; font-style: italic; color: #374151;">
      "${questionTitle}"
    </blockquote>
    <p>Click the button below to view the answer and join the discussion.</p>
    <div style="text-align: center; margin: 35px 0;">
      <a href="${link}" style="background-color: #ec4899; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
        View Answer
      </a>
    </div>
    <p>— The DevFlow Team</p>
  `;

  try {
    await transporter.sendMail({
      from: `"DevFlow Notifications" <${process.env.EMAIL_USER}>`,
      to,
      subject: 'New Answer to your Question!',
      html: baseTemplate('You have a new answer', content),
    });
  } catch (error) {
    console.error('Error sending answer notification email:', error);
  }
};

export const sendAchievementEmail = async (to, name, reputation) => {
  const content = `
    <p>Hi ${name},</p>
    <p>Congratulations! Your contributions are making a real impact.</p>
    <div style="text-align: center; margin: 30px 0; padding: 20px; background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 12px;">
      <div style="font-size: 48px; margin-bottom: 10px;">🏆</div>
      <h3 style="color: #92400e; margin: 0; font-size: 20px;">Reputation Milestone</h3>
      <p style="color: #b45309; font-size: 24px; font-weight: bold; margin: 10px 0 0 0;">
        ${reputation} Points
      </p>
    </div>
    <p>Thank you for helping others and being an amazing part of the DevFlow community. Keep up the excellent work!</p>
    <div style="text-align: center; margin: 35px 0;">
      <a href="http://localhost:5174/profile" style="background-color: #f59e0b; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
        View Profile
      </a>
    </div>
    <p>— The DevFlow Team</p>
  `;

  try {
    await transporter.sendMail({
      from: `"DevFlow Achievements" <${process.env.EMAIL_USER}>`,
      to,
      subject: `Achievement Unlocked: ${reputation} Reputation! 🏆`,
      html: baseTemplate('Milestone Reached!', content),
    });
  } catch (error) {
    console.error('Error sending achievement email:', error);
  }
};

export const sendNewLoginEmail = async (to, name, device, os, browser, ip, time) => {
  const content = `
    <p>Hi ${name},</p>
    <p>We noticed a new login to your DevFlow account from a new device.</p>
    <div style="background-color: #f3f4f6; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 0 8px 8px 0;">
      <p style="margin: 0 0 10px 0;"><strong>Device:</strong> ${device || 'Unknown Device'}</p>
      <p style="margin: 0 0 10px 0;"><strong>OS:</strong> ${os || 'Unknown OS'}</p>
      <p style="margin: 0 0 10px 0;"><strong>Browser:</strong> ${browser || 'Unknown Browser'}</p>
      <p style="margin: 0 0 10px 0;"><strong>IP Address:</strong> ${ip}</p>
      <p style="margin: 0;"><strong>Time:</strong> ${time}</p>
    </div>
    <p>If this was you, you can safely ignore this email.</p>
    <p>If you don't recognize this activity, please secure your account by logging out of all devices and resetting your password immediately.</p>
    <div style="text-align: center; margin: 35px 0;">
      <a href="http://localhost:5174/profile" style="background-color: #ef4444; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
        Review Account Activity
      </a>
    </div>
    <p>— The DevFlow Security Team</p>
  `;

  try {
    await transporter.sendMail({
      from: `"DevFlow Security" <${process.env.EMAIL_USER}>`,
      to,
      subject: 'Security Alert: New Login Detected',
      html: baseTemplate('New Login Detected', content),
    });
  } catch (error) {
    console.error('Error sending new login email:', error);
  }
};
