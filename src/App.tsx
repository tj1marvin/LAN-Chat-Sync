/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  Send, 
  Upload, 
  Users, 
  MessageSquare, 
  FileText, 
  Download, 
  Shield,
  Circle,
  Hash,
  Activity,
  Terminal,
  Paperclip
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { Message, User, ServerToClientEvents, ClientToServerEvents } from './types.ts';

const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io();

export default function App() {
  const [username, setUsername] = useState<string>('');
  const [isJoined, setIsJoined] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [inputText, setInputText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    socket.on('message:received', (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    socket.on('users:update', (updatedUsers) => {
      setUsers(updatedUsers);
    });

    socket.on('history:loaded', (history) => {
      setMessages(history);
    });

    return () => {
      socket.off('message:received');
      socket.off('users:update');
      socket.off('history:loaded');
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      socket.emit('user:join', username);
      setIsJoined(true);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim()) {
      socket.emit('message:send', inputText);
      setInputText('');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('userId', socket.id || '');
    formData.append('username', username);

    try {
      await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
    } catch (err) {
      console.error('Upload failed', err);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!isJoined) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center p-4 font-sans text-slate-50">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-[#0f172a] border border-[#1e293b] rounded-2xl shadow-2xl p-8"
        >
          <div className="flex flex-col items-center text-center mb-8">
            <div className="p-4 bg-sky-500/10 rounded-2xl text-sky-400 mb-4 border border-sky-500/20">
              <Terminal size={32} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-sky-400">LANNode v1.0</h1>
            <p className="text-[10px] uppercase tracking-widest text-slate-500 mt-1 font-bold">Local P2P Network Only</p>
          </div>

          <form onSubmit={handleJoin} className="space-y-6">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2">System Identity</label>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter nickname..."
                className="w-full bg-[#1e293b] border border-[#334155] rounded-xl p-4 outline-none focus:border-sky-500 transition-all text-sm"
                autoFocus
              />
            </div>
            <button 
              type="submit"
              className="w-full bg-sky-600 text-white py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-sky-500 transition-all shadow-lg shadow-sky-900/20 flex items-center justify-center gap-2"
            >
              Initialize Session
              <Activity size={16} className="text-sky-200" />
            </button>
          </form>

          <div className="mt-10 pt-6 border-t border-[#1e293b] flex justify-between items-center opacity-70">
            <div className="flex items-center gap-2">
              <Shield size={12} className="text-sky-400" />
              <span className="text-[10px] font-mono text-slate-400">ENCRYPTED_LAN</span>
            </div>
            <div className="flex items-center gap-2">
              <Circle size={8} fill="currentColor" className="text-emerald-400 animate-pulse" />
              <span className="text-[10px] font-mono text-slate-400">ONLINE</span>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#020617] flex flex-col font-sans text-slate-200 overflow-hidden">
      {/* Header */}
      <header className="border-b border-slate-800 bg-[#0f172a]/80 backdrop-blur-md z-20 flex items-center justify-between px-6 py-3">
        <div className="flex items-center gap-4">
          <div className="p-2 bg-sky-500/10 rounded-lg text-sky-400 border border-sky-500/20">
            <Hash size={20} />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">Global_Channel_Primary</h1>
            <div className="flex items-center gap-2 text-[10px] font-medium text-slate-500 uppercase">
              <span className="flex items-center gap-1 text-emerald-400"><Circle size={6} fill="currentColor" /> ON_PREM</span>
              <span className="opacity-30">•</span>
              <span className="flex items-center gap-1"><Users size={10} /> {users.length} NODE(S) ACTIVE</span>
            </div>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-6">
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase text-slate-600">Local Identity</p>
            <p className="text-xs font-semibold text-sky-400">{username}</p>
          </div>
          <div className="h-8 w-[1px] bg-slate-800"></div>
          <button 
            onClick={() => window.location.reload()}
            className="text-[10px] font-bold uppercase bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg transition-colors border border-slate-700"
          >
            Terminal Reset
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar - Node List */}
        <aside className="w-72 border-r border-slate-800 bg-[#0f172a] hidden lg:flex flex-col">
          <div className="p-4 border-b border-slate-800 bg-slate-900/50 flex justify-between items-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
              Connected Peers ({users.length})
            </p>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {users.map(u => (
              <div 
                key={u.id} 
                className={`flex items-center gap-3 p-3 rounded-xl transition-all border border-transparent group cursor-default ${u.id === socket.id ? 'bg-slate-800/50 border-slate-700' : 'hover:bg-slate-800/30'}`}
              >
                <div className="relative">
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow-inner" 
                    style={{ backgroundColor: `${u.color}33`, color: u.color, border: `1px solid ${u.color}66` }}
                  >
                    {u.username.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-[#0f172a] rounded-full"></div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-200">{u.username}</p>
                  <p className="text-[10px] font-mono text-slate-500 uppercase">{u.id === socket.id ? 'Local Node' : 'Remote Peer'}</p>
                </div>
                {u.id === socket.id && (
                  <div className="ml-auto w-1.5 h-1.5 bg-sky-400 rounded-full shadow-[0_0_8px_rgba(56,189,248,0.6)]"></div>
                )}
              </div>
            ))}
          </div>
          <div className="p-4 bg-slate-900 border-t border-slate-800">
            <div className="text-[10px] text-slate-500 mb-2 uppercase font-bold tracking-widest">Local Buffer Sync</div>
            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: "35%" }}
                className="bg-sky-500 h-full shadow-[0_0_8px_rgba(14,165,233,0.4)]"
              ></motion.div>
            </div>
            <div className="flex justify-between mt-2 text-[10px] font-medium text-slate-400">
              <span>ACTIVE SESSION</span>
              <span className="text-sky-400">DB: LOCALHOST</span>
            </div>
          </div>
        </aside>

        {/* Message Area */}
        <section className="flex-1 flex flex-col bg-[#020617] relative">
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-8 space-y-4"
          >
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center opacity-10 select-none pointer-events-none">
                <MessageSquare size={120} strokeWidth={1} />
                <p className="mt-4 font-bold text-lg tracking-[0.3em] uppercase">No logs detected</p>
              </div>
            )}
            
            <div className="flex flex-col gap-3">
              {messages.map((msg, i) => {
                const isMe = msg.userId === socket.id;
                const prevMsg = messages[i-1];
                const showHeader = !prevMsg || prevMsg.userId !== msg.userId;

                return (
                  <div key={msg.id} className={`flex flex-col ${showHeader ? 'mt-6' : 'mt-1'} ${isMe ? 'items-end' : 'items-start'}`}>
                    {showHeader && (
                      <div className={`flex items-center gap-2 mb-1.5 px-1 ${isMe ? 'flex-row-reverse' : ''}`}>
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-tight">{msg.username}</span>
                        <span className="text-[9px] font-mono text-slate-600">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    )}
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className={`max-w-[75%] p-4 relative group ${
                        isMe 
                          ? 'bg-sky-700 text-white rounded-2xl rounded-tr-none shadow-lg shadow-sky-950/20' 
                          : 'bg-slate-800 text-slate-200 rounded-2xl rounded-tl-none border border-slate-700/50'
                      }`}
                    >
                      {msg.type === 'text' ? (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <div className="flex flex-col gap-3">
                          <p className="text-[11px] font-semibold opacity-70 uppercase tracking-wider italic">Outgoing File Transmission</p>
                          <div className={`flex items-center gap-4 p-4 rounded-xl border ${
                            isMe ? 'bg-sky-800/40 border-sky-400/20' : 'bg-slate-900 border-slate-700'
                          }`}>
                            <div className={`p-3 rounded-xl ${isMe ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20' : 'bg-slate-800 text-sky-400'}`}>
                              <FileText size={24} />
                            </div>
                            <div className="overflow-hidden">
                              <p className="text-sm font-bold truncate">{msg.fileInfo?.name}</p>
                              <p className="text-[10px] font-mono opacity-50 uppercase tracking-tight">
                                {(msg.fileInfo!.size / (1024 * 1024)).toFixed(2)} MB • Integrity Verified
                              </p>
                            </div>
                          </div>
                          <a 
                            href={`/api/files/${msg.fileInfo?.path}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold uppercase text-[10px] tracking-widest transition-all ${
                              isMe 
                                ? 'bg-white text-sky-700 hover:bg-slate-100' 
                                : 'bg-sky-600 text-white hover:bg-sky-500 shadow-lg shadow-sky-900/40'
                            }`}
                          >
                            <Download size={14} /> Download Asset
                          </a>
                        </div>
                      )}
                    </motion.div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Input Box */}
          <div className="p-6 pb-8 bg-[#0f172a]/95 backdrop-blur-xl border-t border-slate-800 shadow-[0_-20px_50px_rgba(0,0,0,0.5)]">
            <form onSubmit={handleSendMessage} className="flex gap-4 items-center">
              <div className="flex-1 relative flex items-center">
                <input 
                  type="text" 
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type local message..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-2xl py-4 px-6 pr-14 focus:outline-none focus:border-sky-500 transition-all text-sm text-slate-100 placeholder:text-slate-500"
                />
                <button 
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="absolute right-4 p-2 text-slate-400 hover:text-sky-400 transition-all disabled:opacity-30"
                  title="Attach File"
                >
                  {isUploading ? (
                    <div className="w-5 h-5 border-2 border-sky-400 border-t-transparent animate-spin rounded-full" />
                  ) : (
                    <Paperclip size={22} />
                  )}
                </button>
              </div>
              <button 
                type="submit"
                disabled={!inputText.trim()}
                className="bg-sky-600 hover:bg-sky-500 text-white p-4 rounded-2xl transition-all disabled:opacity-20 shadow-lg shadow-sky-900/40"
              >
                <Send size={24} />
              </button>
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
              />
            </form>
            <div className="mt-4 flex justify-between items-center text-[10px] text-slate-500 px-1 font-mono uppercase tracking-[0.2em]">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5"><Activity size={10} className="text-emerald-500" /> P2P SYNC: ACTIVE</span>
                <span className="flex items-center gap-1.5"><Shield size={10} className="text-sky-500" /> SSL_LAN_SECURE</span>
              </div>
              <div>ISP_GATEWAY: OFFLINE</div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
