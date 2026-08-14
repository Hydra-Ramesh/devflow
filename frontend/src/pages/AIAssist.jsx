import { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Menu, Plus, MessageSquare, ShieldAlert, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import useAuthStore from '../store/useAuthStore';
import toast from 'react-hot-toast';
import { socket } from '../services/socket';

export default function AIAssist() {
  const { user } = useAuthStore();
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchSessions();

    if (socket) {
      socket.on('ai_message_chunk', (data) => {
        setIsLoading(false);
        setMessages(prev => {
          const lastMsg = prev[prev.length - 1];
          if (lastMsg && lastMsg.id === 'temp_ai') {
            return [...prev.slice(0, -1), { ...lastMsg, content: lastMsg.content + data.content }];
          } else {
            return [...prev, { id: 'temp_ai', role: 'ai', content: data.content }];
          }
        });
        scrollToBottom();
      });

      socket.on('new_ai_message', (data) => {
        setIsLoading(false);
        setMessages(prev => {
          const filtered = prev.filter(m => m.id !== 'temp_ai' && m.id !== data.message.id);
          return [...filtered, data.message];
        });
        scrollToBottom();
        
        if (data.sessionId && activeSession?.id !== data.sessionId) {
           fetchSessions();
        }
      });
    }

    return () => {
      if (socket) {
        socket.off('ai_message_chunk');
        socket.off('new_ai_message');
      }
    };
  }, []);

  const fetchSessions = async () => {
    try {
      const res = await api.get('/ai/chat');
      setSessions(res.data.sessions);
      if (res.data.sessions.length > 0 && !activeSession) {
        handleSelectSession(res.data.sessions[0].id);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleSelectSession = async (id) => {
    try {
      const res = await api.get(`/ai/chat/${id}`);
      setActiveSession(res.data.session);
      setMessages(res.data.session.messages);
      scrollToBottom();
    } catch (error) {
      toast.error('Failed to load chat history');
    }
  };

  const startNewChat = () => {
    setActiveSession(null);
    setMessages([]);
  };

  const handleDeleteSession = async (sessionId) => {
    try {
      await api.delete(`/ai/chat/${sessionId}`);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      if (activeSession?.id === sessionId) {
        setActiveSession(null);
        setMessages([]);
      }
      toast.success('Session deleted');
    } catch (error) {
      toast.error('Failed to delete session');
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!activeSession) return;
    try {
      await api.delete(`/ai/chat/${activeSession.id}/messages/${messageId}`);
      setMessages(prev => prev.filter(m => m.id !== messageId));
    } catch (error) {
      toast.error('Failed to delete message');
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = { role: 'user', content: input, id: Date.now().toString() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    scrollToBottom();

    try {
      const res = await api.post('/ai/chat', {
        sessionId: activeSession?.id,
        message: userMessage.content
      });

      if (!activeSession) {
        // New session was created
        setActiveSession(res.data.session);
        setSessions(prev => [res.data.session, ...prev]);
      }
      
      // Wait for socket to receive the actual response
      scrollToBottom();
    } catch (error) {
      toast.error('AI is currently unavailable');
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] bg-white dark:bg-[#1E293B] rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden relative">
      
      {/* Mobile Sidebar Overlay */}
      {!isSidebarOpen && (
        <button 
          onClick={() => setIsSidebarOpen(true)}
          className="lg:hidden absolute top-4 left-4 z-20 p-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-sm"
        >
          <Menu className="w-5 h-5 text-zinc-600 dark:text-zinc-300" />
        </button>
      )}

      {/* Sidebar */}
      <AnimatePresence>
        {(isSidebarOpen || window.innerWidth >= 1024) && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 320, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="w-80 border-r border-zinc-200 dark:border-zinc-800 flex flex-col bg-zinc-50 dark:bg-zinc-900/50 absolute lg:relative z-10 h-full"
          >
            <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <Bot className="w-5 h-5 text-blue-500" /> AI Assistant
              </h2>
              <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2">
                <Menu className="w-5 h-5 text-zinc-500" />
              </button>
            </div>
            
            <div className="p-4">
              <button 
                onClick={startNewChat}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
              >
                <Plus className="w-4 h-4" /> New Chat
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-1">
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 px-2">History</p>
              {sessions.length === 0 ? (
                <p className="text-sm text-zinc-500 px-2">No past conversations.</p>
              ) : (
                sessions.map(session => (
                  <button
                    key={session.id}
                    onClick={() => handleSelectSession(session.id)}
                    className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-sm ${
                      activeSession?.id === session.id 
                        ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium' 
                        : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{session.title}</span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white dark:bg-[#0a0a0a]">
        
        {/* Header */}
        <div className="h-16 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between px-6 pl-16 lg:pl-6 bg-white dark:bg-zinc-900/50">
          <h3 className="font-semibold text-zinc-900 dark:text-white truncate">
            {activeSession ? activeSession.title : 'New Conversation'}
          </h3>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-medium px-2.5 py-1 bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 rounded-full">
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              Gemini 2.5 Flash
            </div>
            {activeSession && (
              <button 
                onClick={() => setShowDeleteConfirm(true)}
                className="p-1.5 text-zinc-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                title="Delete Chat Session"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-500/10 rounded-2xl flex items-center justify-center mb-6">
                <Bot className="w-8 h-8 text-blue-500" />
              </div>
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-white mb-2">How can I help you code?</h2>
              <p className="text-zinc-500 mb-8">
                I can help you debug errors, explain complex code, write unit tests, or architect new features.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                <button onClick={() => setInput('Explain how React useEffect works under the hood')} className="text-left p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 hover:border-blue-500/30 transition-colors">
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Explain how</p>
                  <p className="text-xs text-zinc-500 truncate">React useEffect works under the hood</p>
                </button>
                <button onClick={() => setInput('Write a regex to validate email addresses')} className="text-left p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 hover:border-blue-500/30 transition-colors">
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Write a regex</p>
                  <p className="text-xs text-zinc-500 truncate">to validate email addresses</p>
                </button>
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={idx} className={`flex gap-4 max-w-4xl mx-auto group ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  msg.role === 'user' ? 'bg-zinc-200 dark:bg-zinc-700' : 'bg-blue-100 dark:bg-blue-900'
                }`}>
                  {msg.role === 'user' ? (
                    user?.avatarUrl ? <img src={user.avatarUrl} className="w-8 h-8 rounded-full" /> : <User className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
                  ) : (
                    <Bot className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  )}
                </div>
                
                <div className={`flex flex-col gap-1 min-w-0 relative ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <span className="text-xs font-medium text-zinc-500 px-1">
                    {msg.role === 'user' ? 'You' : 'DevFlow AI'}
                  </span>
                  <div className={`prose dark:prose-invert max-w-none text-sm md:text-base px-5 py-3.5 rounded-2xl relative ${
                    msg.role === 'user' 
                      ? 'bg-blue-600 text-white rounded-tr-none prose-p:text-white' 
                      : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-900 dark:text-zinc-100 rounded-tl-none border border-zinc-200 dark:border-zinc-700/50'
                  }`}>
                    {/* We should ideally use a markdown parser here, but standard text rendering for now */}
                    <div dangerouslySetInnerHTML={{ __html: msg.content.replace(/\n/g, '<br/>') }} />
                    
                    {msg.id && (
                      <button
                        onClick={() => handleDeleteMessage(msg.id)}
                        className={`absolute top-1/2 -translate-y-1/2 p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-full opacity-0 group-hover:opacity-100 transition-all ${
                          msg.role === 'user' ? '-left-10' : '-right-10'
                        }`}
                        title="Delete message"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          
          {isLoading && (
            <div className="flex gap-4 max-w-4xl mx-auto">
              <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                <Bot className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="bg-zinc-100 dark:bg-zinc-800/80 rounded-2xl rounded-tl-none px-5 py-4 border border-zinc-200 dark:border-zinc-700/50">
                <div className="flex gap-1.5 items-center h-4">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 sm:p-6 bg-white dark:bg-zinc-900/50 border-t border-zinc-200 dark:border-zinc-800">
          <form onSubmit={handleSend} className="max-w-4xl mx-auto relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything..."
              disabled={isLoading}
              className="w-full bg-zinc-100 dark:bg-zinc-800 border-none rounded-xl pl-4 pr-12 py-3.5 focus:ring-2 focus:ring-blue-500 text-sm disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <p className="text-center text-[10px] text-zinc-500 mt-2">
            AI can make mistakes. Consider verifying important information.
          </p>
        </div>
      </div>

      {/* Delete Session Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl shadow-xl max-w-sm w-full mx-4 border border-zinc-200 dark:border-zinc-800">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-2">Delete AI Session?</h3>
            <p className="text-zinc-500 text-sm mb-6">Are you sure you want to delete this chat session? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowDeleteConfirm(false)} 
                className="flex-1 py-2 rounded-lg font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 dark:text-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => { handleDeleteSession(activeSession.id); setShowDeleteConfirm(false); }} 
                className="flex-1 py-2 rounded-lg font-medium text-white bg-red-600 hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
