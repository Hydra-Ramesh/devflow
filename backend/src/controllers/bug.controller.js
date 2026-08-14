import BugReport from '../models/BugReport.js';
import { prisma } from '../config/prisma.js';
import catchAsync from '../utils/catchAsync.js';

export const createBugReport = catchAsync(async (req, res) => {
  const { description } = req.body;
  const userId = req.user.id;

  const bugReport = await BugReport.create({
    reporterId: userId,
    description,
  });

  // Notify admins
  const admins = await prisma.user.findMany({ where: { role: 'ADMIN' } });
  
  // Optionally create a notification for admins here...
  // Promise.all(admins.map(admin => prisma.notification.create({...})))

  res.status(201).json({
    message: 'Bug report created successfully',
    bugReport,
  });
});

export const getBugReports = catchAsync(async (req, res) => {
  const bugReports = await BugReport.find().sort({ createdAt: -1 }).lean();
  
  // Fetch user details for each reporter
  const populatedReports = await Promise.all(bugReports.map(async (report) => {
    const user = await prisma.user.findUnique({
      where: { id: report.reporterId },
      select: { id: true, fullName: true, avatarUrl: true, email: true },
    });
    return { ...report, reporter: user };
  }));

  res.status(200).json(populatedReports);
});

export const resolveBugReport = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { adminReply } = req.body;
  const adminId = req.user.id;

  const bugReport = await BugReport.findByIdAndUpdate(
    id,
    {
      status: 'RESOLVED',
      adminReply,
      resolvedBy: adminId,
      resolvedAt: new Date(),
    },
    { new: true }
  );

  if (!bugReport) {
    return res.status(404).json({ message: 'Bug report not found' });
  }

  // Create notification for the user
  await prisma.notification.create({
    data: {
      recipientId: bugReport.reporterId,
      actorId: adminId,
      type: 'MESSAGE_REQUEST', // Using existing enum or string
      entityId: id, // Could be the bug report ID
    }
  });

  res.status(200).json({
    message: 'Bug report resolved successfully',
    bugReport,
  });
});
