import { createContext, useContext } from 'react';
import { io } from 'socket.io-client';

const SERVER_URL = 'http://localhost:4000';

const socket = io(SERVER_URL, { autoConnect: true });

const SocketContext = createContext(socket);

export function SocketProvider({ children }) {
  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}

export default SocketContext;
