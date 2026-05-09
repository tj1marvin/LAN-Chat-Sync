export interface User {
  id: string;
  username: string;
  color: string;
  lastActive: number;
}

export interface Message {
  id: string;
  userId: string;
  username: string;
  content: string;
  timestamp: number;
  type: 'text' | 'file';
  fileInfo?: {
    name: string;
    size: number;
    path: string;
    mimeType: string;
  };
}

export interface ServerToClientEvents {
  'message:received': (message: Message) => void;
  'users:update': (users: User[]) => void;
  'history:loaded': (messages: Message[]) => void;
}

export interface ClientToServerEvents {
  'user:join': (username: string) => void;
  'message:send': (content: string) => void;
}
