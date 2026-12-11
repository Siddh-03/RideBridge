// Lets controllers push live events to connected users without importing
// the Socket.IO server directly.
let io = null;

const setIO = (instance) => {
  io = instance;
};

// Every connected user sits in a room named after their user id
const emitToUser = (userId, event, payload) => {
  if (!io || !userId) return;
  io.to(String(userId)).emit(event, payload);
};

module.exports = { setIO, emitToUser };
