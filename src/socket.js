import { io } from 'socket.io-client';

let socket = null;

/**
 * Initializes and returns the shared Socket.IO instance for real-time messaging
 * @param {Object} user - The current authenticated user
 */
export function getSocket(user) {
  if (!socket) {
    socket = io('/', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      auth: {
        userId: user?.id,
        userName: user?.name
      }
    });
  } else if (user?.id && (!socket.auth || socket.auth.userId !== user.id)) {
    socket.auth = {
      userId: user.id,
      userName: user.name
    };
    if (socket.connected) {
      socket.disconnect().connect();
    }
  }

  return socket;
}

/**
 * Cleanly disconnects the socket
 */
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
