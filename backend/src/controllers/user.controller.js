const userService = require('../services/user.service');
const auditService = require('../services/audit.service');

const getDashboardData = async (request, reply) => {
  const { id } = request.params;
  const userId = parseInt(id);
  
  try {
    const data = await userService.getDashboardData(userId);
    return { success: true, ...data };
  } catch (error) {
    if (error.statusCode) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    throw error;
  }
}

const createUser = async (request, reply) => {
  const managerId = request.user.id; // The creator is the manager

  try {
    const user = await userService.createUser(request.body, managerId);
    
    await auditService.logAction({
      userId: managerId,
      action: 'USER_CREATED',
      resource: 'User',
      resourceId: user.id,
      details: { email: user.email, role: user.role },
      ipAddress: request.ip
    });

    return { success: true, user };
  } catch (error) {
    if (error.statusCode) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    throw error;
  }
}

const getAllUsers = async (request, reply) => {
  const currentUserId = request.user.id;
  const page = parseInt(request.query.page, 10) || 1;
  const limit = parseInt(request.query.limit, 10) || 50;
  const scope = request.query.scope;
  
  if (scope === 'admin-management' && request.user.role !== 'ADMIN') {
    return reply.code(403).send({ error: 'Forbidden: Admin access required for user management directory' });
  }

  try {
    const users = await userService.getAllUsers(currentUserId, page, limit, scope, request.user);
    return { success: true, users };
  } catch (error) {
    if (error.statusCode) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    throw error;
  }
}

const getMyTeam = async (request, reply) => {
  const currentUserId = request.user.id;
  try {
    const team = await userService.getMyTeam(currentUserId);
    return { success: true, team };
  } catch (error) {
    if (error.statusCode) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    throw error;
  }
}

const getPotentialManagers = async (request, reply) => {
  try {
    const managers = await userService.getPotentialManagers();
    return { success: true, managers };
  } catch (error) {
    if (error.statusCode) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    throw error;
  }
}

const promoteUser = async (request, reply) => {
  const targetUserId = parseInt(request.params.id);
  const { newRole } = request.body;
  const requesterRole = request.user.role;

  try {
    const user = await userService.promoteUser(targetUserId, newRole, requesterRole);

    await auditService.logAction({
      userId: request.user.id,
      action: 'USER_PROMOTED',
      resource: 'User',
      resourceId: user.id,
      details: { targetUserId, oldRole: user.oldRole, newRole, outcome: 'SUCCESS' },
      ipAddress: request.ip
    });

    return { success: true, user };
  } catch (error) {
    if (error.statusCode) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    throw error;
  }
}

const getLeaderboard = async (request, reply) => {
  try {
    const leaderboard = await userService.getLeaderboard();
    return { success: true, leaderboard };
  } catch (error) {
    if (error.statusCode) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    throw error;
  }
}

const toggleUserStatus = async (request, reply) => {
  const userId = parseInt(request.params.id);
  
  try {
    const isActive = await userService.toggleUserStatus(userId);

    await auditService.logAction({
      userId: request.user.id,
      action: 'USER_STATUS_TOGGLED',
      resource: 'User',
      resourceId: userId,
      details: { isActive },
      ipAddress: request.ip
    });

    return { success: true, isActive };
  } catch (error) {
    if (error.statusCode) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    throw error;
  }
}

const deleteUser = async (request, reply) => {
  const userId = parseInt(request.params.id);
  
  try {
    await userService.deleteUser(userId, request.user);
    return { success: true };
  } catch (error) {
    if (error.statusCode) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    throw error;
  }
}

const getUserById = async (request, reply) => {
  const userId = parseInt(request.params.id, 10);
  if (isNaN(userId)) {
    return reply.code(400).send({ error: 'Invalid user ID format. Must be an integer.' });
  }
  try {
    const user = await userService.getUserById(userId);
    return { success: true, user };
  } catch (error) {
    if (error.statusCode) return reply.code(error.statusCode).send({ error: error.message });
    throw error;
  }
}

const updateUser = async (request, reply) => {
  const targetUserId = parseInt(request.params.id, 10);
  if (isNaN(targetUserId)) {
    return reply.code(400).send({ error: 'Invalid user ID format. Must be an integer.' });
  }
  const requester = request.user;
  try {
    const user = await userService.updateUser(targetUserId, request.body, requester);
    return { success: true, user };
  } catch (error) {
    if (error.statusCode) return reply.code(error.statusCode).send({ error: error.message });
    throw error;
  }
}

const updateProfile = async (request, reply) => {
  const userId = parseInt(request.params.id, 10);
  if (isNaN(userId)) {
    return reply.code(400).send({ error: 'Invalid user ID format. Must be an integer.' });
  }
  const requester = request.user;
  try {
    const user = await userService.updateProfile(userId, request.body, requester);
    return { success: true, user };
  } catch (error) {
    if (error.statusCode) return reply.code(error.statusCode).send({ error: error.message });
    throw error;
  }
}

const bulkUpdateDepartment = async (request, reply) => {
  const { userIds, department } = request.body;
  const requester = request.user;
  
  try {
    const result = await userService.bulkUpdateDepartment(userIds, department, requester.id);
    
    await auditService.logAction({
      userId: requester.id,
      action: 'USERS_DEPARTMENT_UPDATED',
      resource: 'User',
      details: { updatedCount: result.updatedCount, newDepartment: department },
      ipAddress: request.ip
    });

    return { success: true, ...result };
  } catch (error) {
    if (error.statusCode) return reply.code(error.statusCode).send({ error: error.message });
    throw error;
  }
}

const bulkUploadUsers = async (request, reply) => {
  let data;
  try {
    data = await request.file({
      limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
      }
    });
  } catch (err) {
    return reply.code(400).send({ error: 'File upload error: ' + err.message });
  }

  if (!data) {
    return reply.code(400).send({ error: 'No file uploaded' });
  }

  const filename = data.filename || '';
  const mimetype = data.mimetype || '';
  const isCsv = filename.toLowerCase().endsWith('.csv') || mimetype === 'text/csv' || mimetype === 'application/vnd.ms-excel';
  if (!isCsv) {
    return reply.code(400).send({ error: 'Invalid file format. Only CSV files (.csv) are allowed.' });
  }
  
  const requesterId = request.user.id;
  try {
    const result = await userService.bulkUploadUsers(data.file, requesterId);

    if (data.file.truncated) {
      return reply.code(400).send({ error: 'File size exceeds 5MB limit' });
    }
    
    await auditService.logAction({
      userId: requesterId,
      action: 'USERS_BULK_UPLOADED',
      resource: 'User',
      details: { count: result.count },
      ipAddress: request.ip
    });

    return { success: true, count: result.count, errors: result.errors };
  } catch (error) {
    if (error.statusCode) return reply.code(error.statusCode).send({ error: error.message });
    return reply.code(400).send({ error: error.message || 'Error processing CSV file' });
  }
}

const changeUserPassword = async (request, reply) => {
  const userId = parseInt(request.params.id, 10);
  const { newPassword } = request.body;
  const result = await userService.changeUserPassword(userId, newPassword, request.user);
  return { success: true, message: 'User password updated successfully', ...result };
};

module.exports = { getDashboardData, createUser, promoteUser, getLeaderboard, getAllUsers, getMyTeam, getPotentialManagers, toggleUserStatus, deleteUser, getUserById, updateUser, updateProfile, bulkUpdateDepartment, bulkUploadUsers, changeUserPassword }
