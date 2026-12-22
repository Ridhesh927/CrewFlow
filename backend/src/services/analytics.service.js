const prisma = require('../prismaClient');
const ApiError = require('../plugins/ApiError');
const { Parser } = require('json2csv');

const getUserAnalytics = async (targetUserId, requester) => {
  const { role, id: requesterId } = requester;

  const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }

  if (role !== 'ADMIN' && requesterId !== targetUserId && targetUser.managerId !== requesterId) {
    throw new ApiError(403, 'Unauthorized to view this user\'s analytics');
  }

  const ratings = await prisma.rating.aggregate({
    where: { userId: targetUserId },
    _avg: { rating: true }
  });

  const taskCompletions = await prisma.proof.count({
    where: { internId: targetUserId, status: 'Approved' }
  });

  const attendances = await prisma.attendance.groupBy({
    by: ['status'],
    where: { userId: targetUserId },
    _count: { status: true }
  });

  const attendanceStats = attendances.reduce((acc, curr) => {
    acc[curr.status] = curr._count.status;
    return acc;
  }, { Present: 0, Absent: 0, Late: 0, Leave: 0 });

  return {
    user: {
      id: targetUser.id,
      name: targetUser.name,
      department: targetUser.department
    },
    analytics: {
      averageRating: ratings._avg.rating || 0,
      taskCompletions,
      attendanceStats
    }
  };
};

const getTeamAnalytics = async (requester, departmentQuery) => {
  const { role, id: requesterId } = requester;

  let usersQuery;

  if (role === 'ADMIN') {
    if (departmentQuery) {
      usersQuery = { department: departmentQuery };
    }
    else {
       usersQuery = { role: { not: 'ADMIN' } };
    }
  } else if (role === 'SENIOR_TL') {
    // SENIOR_TL scope is server-constrained to their allowed department
    const targetDept = requester.department || departmentQuery;
    usersQuery = targetDept 
      ? { department: targetDept, role: { notIn: ['ADMIN', 'SENIOR_TL'] } }
      : { managerId: requesterId };
  } else {
    // TL and CAPTAIN can only view their direct subordinates
    usersQuery = { managerId: requesterId };
  }

  const users = await prisma.user.findMany({
    where: usersQuery,
    select: { id: true, name: true, department: true }
  });

  if (users.length === 0) {
    return [];
  }

  const userIds = users.map(u => u.id);

  const ratings = await prisma.rating.groupBy({
    by: ['userId'],
    where: { userId: { in: userIds } },
    _avg: { rating: true }
  });

  const taskCompletions = await prisma.proof.groupBy({
    by: ['internId'],
    where: { internId: { in: userIds }, status: 'Approved' },
    _count: { id: true }
  });

  const attendances = await prisma.attendance.groupBy({
    by: ['userId', 'status'],
    where: { userId: { in: userIds } },
    _count: { status: true }
  });

  const analyticsMap = new Map();
  users.forEach(user => {
    analyticsMap.set(user.id, {
      user,
      averageRating: 0,
      taskCompletions: 0,
      attendanceStats: { Present: 0, Absent: 0, Late: 0, Leave: 0 }
    });
  });

  ratings.forEach(r => {
    if(analyticsMap.has(r.userId)) {
      const avg = Number(r._avg.rating);
      analyticsMap.get(r.userId).averageRating = Number.isFinite(avg) ? parseFloat(avg.toFixed(2)) : 0;
    }
  });

  taskCompletions.forEach(t => {
    if(analyticsMap.has(t.internId)) {
      const count = Number(t._count.id);
      analyticsMap.get(t.internId).taskCompletions = Number.isFinite(count) ? count : 0;
    }
  });

  attendances.forEach(a => {
    if(analyticsMap.has(a.userId)) {
      const count = Number(a._count.status);
      analyticsMap.get(a.userId).attendanceStats[a.status] = Number.isFinite(count) ? count : 0;
    }
  });

  return Array.from(analyticsMap.values());
};

const getTrendsAnalytics = async (targetUserId, requester) => {
  const { role, id: requesterId } = requester;

  const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }

  if (role !== 'ADMIN' && requesterId !== targetUserId && targetUser.managerId !== requesterId) {
    throw new ApiError(403, 'Unauthorized to view this user\'s analytics');
  }

  // Get ratings grouped by month for trends
  const ratingsByMonth = await prisma.rating.groupBy({
    by: ['month'],
    where: { userId: targetUserId },
    _avg: { rating: true },
    orderBy: { month: 'asc' }
  });

  // Get approved proofs for the user to count task completions by month
  const approvedProofs = await prisma.proof.findMany({
    where: { internId: targetUserId, status: 'Approved' },
    select: { timestamp: true }
  });

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const proofCountsByMonthKey = {};
  approvedProofs.forEach(p => {
    if (p.timestamp) {
      const d = new Date(p.timestamp);
      const nameKey = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      const isoKey = d.toISOString().substring(0, 7);
      proofCountsByMonthKey[nameKey] = (proofCountsByMonthKey[nameKey] || 0) + 1;
      proofCountsByMonthKey[isoKey] = (proofCountsByMonthKey[isoKey] || 0) + 1;
    }
  });

  const trends = ratingsByMonth.map(r => {
    const avg = Number(r._avg.rating);
    return {
      month: r.month,
      averageRating: Number.isFinite(avg) ? parseFloat(avg.toFixed(2)) : 0,
      tasksCompleted: proofCountsByMonthKey[r.month] || 0
    };
  });

  return { trends };
};

const MAX_EXPORT_ROWS = 5000;

const exportAttendanceCsv = async (requester, startDate, endDate) => {
  const { role, department } = requester;
  
  let whereClause = {};
  if (role !== 'ADMIN') {
    whereClause.user = { department };
  }

  if (startDate && endDate) {
    if (new Date(startDate) > new Date(endDate)) {
      throw new ApiError(400, 'startDate cannot be after endDate');
    }
    whereClause.date = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    };
  }

  const attendances = await prisma.attendance.findMany({
    where: whereClause,
    include: {
      user: { select: { name: true, email: true, department: true } }
    },
    orderBy: { date: 'desc' },
    take: MAX_EXPORT_ROWS
  });

  const data = attendances.map(a => ({
    Name: a.user.name,
    Email: a.user.email,
    Department: a.user.department,
    Date: a.date.toISOString().split('T')[0],
    Status: a.status,
    Remarks: a.remarks || ''
  }));

  if (data.length === 0) return '';
  const parser = new Parser();
  return parser.parse(data);
};

const exportRatingsCsv = async (requester) => {
  const { role, department } = requester;
  
  let whereClause = {};
  if (role !== 'ADMIN') {
    whereClause.user = { department };
  }

  const ratings = await prisma.rating.findMany({
    where: whereClause,
    include: {
      user: { select: { name: true, email: true, department: true } },
      rater: { select: { name: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: MAX_EXPORT_ROWS
  });

  const data = ratings.map(r => ({
    Name: r.user.name,
    Email: r.user.email,
    Department: r.user.department,
    Month: r.month,
    Rating: r.rating,
    Comments: r.comments,
    Rater: r.rater.name
  }));

  if (data.length === 0) return '';
  const parser = new Parser();
  return parser.parse(data);
};

module.exports = {
  getUserAnalytics,
  getTeamAnalytics,
  getTrendsAnalytics,
  exportAttendanceCsv,
  exportRatingsCsv
};
