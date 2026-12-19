const jwt = require('jsonwebtoken');

module.exports = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error: Token missing'));
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded; // Attach user info to the socket
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  const isAuthorizedForRoom = (user, room) => {
    if (!room || typeof room !== 'string') return false;
    if (room === 'General') return true;
    if (room.startsWith('dm:')) {
      const parts = room.split(':');
      if (parts.length !== 3) return false;
      const userIdStr = String(user.id);
      return parts[1] === userIdStr || parts[2] === userIdStr;
    }
    const allowedRoom = user.department || 'General';
    return room === allowedRoom || user.role === 'ADMIN';
  };

  io.on('connection', (socket) => {
    // console.log(`New client connected: ${socket.id}`);

    // User joins their department, General, or DM room
    socket.on('join_room', (room) => {
      if (isAuthorizedForRoom(socket.user, room)) {
         socket.join(room);
      } else {
         socket.emit('error', 'Unauthorized to join this room');
      }
    });

    // Handle incoming chat messages
    socket.on('send_message', (data) => {
      // Enforce server-derived room, identity, role, and timestamp
      const targetRoom = data?.room || socket.user.department || 'General';

      if (!isAuthorizedForRoom(socket.user, targetRoom)) {
        socket.emit('error', 'Unauthorized to send message to this room');
        return;
      }

      const verifiedPayload = {
        room: targetRoom,
        message: typeof data?.message === 'string' ? data.message : '',
        senderId: socket.user.id,
        senderName: socket.user.name || socket.user.email || 'User',
        senderRole: socket.user.role,
        timestamp: new Date().toISOString(),
      };

      // Broadcast to all clients in the room (including sender if they are in the room)
      io.to(targetRoom).emit('receive_message', verifiedPayload);
    });

    // Handle announcements
    socket.on('send_announcement', (data) => {
      if (!['ADMIN', 'SENIOR_TL', 'TL'].includes(socket.user.role)) {
        socket.emit('error', 'Unauthorized to broadcast announcements');
        return;
      }
      if (!data || typeof data.title !== 'string' || !data.title.trim() || typeof data.content !== 'string' || !data.content.trim()) {
        socket.emit('error', 'Invalid announcement payload');
        return;
      }
      const verifiedAnnouncement = {
        title: data.title.trim(),
        content: data.content.trim(),
        targetRole: typeof data.targetRole === 'string' ? data.targetRole : null,
        targetDepartment: typeof data.targetDepartment === 'string' ? data.targetDepartment : null,
        senderId: socket.user.id,
        senderName: socket.user.name || socket.user.email || 'User',
        senderRole: socket.user.role,
        timestamp: new Date().toISOString(),
      };
      io.emit('receive_announcement', verifiedAnnouncement);
    });

    socket.on('disconnect', () => {
      // console.log(`Client disconnected: ${socket.id}`);
    });
  });
};
