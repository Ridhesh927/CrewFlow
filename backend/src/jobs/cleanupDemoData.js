const cron = require('node-cron');
const prisma = require('../prismaClient');

const DEMO_EMAILS = [
  'demo.admin@crewflow.com',
  'demo.seniortl@crewflow.com',
  'demo.tl@crewflow.com',
  'demo.captain@crewflow.com',
  'demo.intern@crewflow.com',
];

const cleanupDemoData = async () => {
  try {
    const cutoff = new Date(Date.now() - 30 * 60 * 1000); // 30 minutes TTL
    const demoUsers = await prisma.user.findMany({
      where: { email: { in: DEMO_EMAILS } },
      select: { id: true },
    });

    if (demoUsers.length === 0) return;
    const demoIds = demoUsers.map((u) => u.id);

    await prisma.$transaction([
      prisma.proof.deleteMany({
        where: { internId: { in: demoIds }, timestamp: { lt: cutoff } },
      }),
      prisma.leaveRequest.deleteMany({
        where: { userId: { in: demoIds }, createdAt: { lt: cutoff } },
      }),
      prisma.announcement.deleteMany({
        where: { authorId: { in: demoIds }, createdAt: { lt: cutoff } },
      }),
      prisma.feedback.deleteMany({
        where: { userId: { in: demoIds }, createdAt: { lt: cutoff } },
      }),
      prisma.document.deleteMany({
        where: { uploadedBy: { in: demoIds }, createdAt: { lt: cutoff } },
      }),
      prisma.attendance.deleteMany({
        where: {
          OR: [{ userId: { in: demoIds } }, { markedBy: { in: demoIds } }],
          createdAt: { lt: cutoff },
        },
      }),
      prisma.rating.deleteMany({
        where: {
          OR: [{ userId: { in: demoIds } }, { raterId: { in: demoIds } }],
          createdAt: { lt: cutoff },
        },
      }),
    ]);
  } catch (error) {
    console.error('[Cron Job] Demo data cleanup error:', error);
  }
};

// Run every 30 minutes
cron.schedule('*/30 * * * *', cleanupDemoData, {
  scheduled: true,
  timezone: 'Asia/Kolkata',
});

module.exports = { cleanupDemoData };
