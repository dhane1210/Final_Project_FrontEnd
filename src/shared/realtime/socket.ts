import { io } from 'socket.io-client'

export function authenticatedSocket(url: string, token: string, reconnectionAttempts = Infinity) {
  return io(url, { autoConnect: false, forceNew: true, auth: { token }, reconnectionAttempts })
}
