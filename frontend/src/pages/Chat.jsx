import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Send, Image as ImageIcon, Search, User, MoreVertical, X, Check, CheckCheck, ShieldAlert, Ban, MessageSquare, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import useAuthStore from '../store/useAuthStore';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useConversations } from '../services/queries';
import { ChatSidebarSkeleton, ChatMessagesSkeleton } from '../components/ui/Skeletons';

export default function Chat() {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [socket, setSocket] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [deleteMessageModal, setDeleteMessageModal] = useState(null);
  const [isMessagesLoading, setIsMessagesLoading] = useState(false);
  
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Initialize Socket
  useEffect(() => {
    if (!user) return;
    
    const newSocket = io(import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:5000', {
      withCredentials: true
    });
    
    setSocket(newSocket);

    newSocket.on('connect', () => {
      newSocket.emit('join_user', user.id);
      newSocket.emit('get_online_users');
    });

    // Receive the full list of currently online users
    newSocket.on('online_users_list', (userIds) => {
      setOnlineUsers(new Set(userIds));
    });

    // A user came online
    newSocket.on('user_online', (userId) => {
      setOnlineUsers(prev => new Set(prev).add(userId));
    });

    // A user went offline
    newSocket.on('user_offline', (userId) => {
      setOnlineUsers(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    });

    return () => newSocket.close();
  }, [user]);

  const { data: cachedConversations, isLoading: isConversationsLoading } = useConversations();

  // Initialize conversations from cache
  useEffect(() => {
    if (cachedConversations) {
      setConversations(cachedConversations);
      
      const targetId = searchParams.get('conversationId');
      if (targetId && !activeChat) {
        const target = cachedConversations.find(c => c.id === targetId);
        if (target) {
          setActiveChat(target);
          setSearchParams({}, { replace: true });
        }
      }
    }
  }, [cachedConversations, searchParams, activeChat, setSearchParams]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    socket.on('new_message_request', (conversation) => {
      setConversations(prev => [conversation, ...prev]);
      toast('New message request!', { icon: '👋' });
    });

    socket.on('conversation_updated', (updatedConv) => {
      setConversations(prev => prev.map(c => c.id === updatedConv.id ? { ...updatedConv, unreadCount: c.unreadCount } : c));
      if (activeChat?.id === updatedConv.id) {
        setActiveChat({ ...updatedConv, unreadCount: activeChat.unreadCount });
      }
    });

    socket.on('new_message', (message) => {
      // If we are the receiver, we should acknowledge receipt
      if (message.senderId !== user.id) {
        if (activeChat && message.conversationId === activeChat.id) {
          // Chat is open, mark as read
          api.put(`/conversations/${message.conversationId}/messages/${message.id}/status`, { status: 'READ' }).catch(() => {});
        } else {
          // Chat is not open but we received it, mark as delivered
          api.put(`/conversations/${message.conversationId}/messages/${message.id}/status`, { status: 'DELIVERED' }).catch(() => {});
        }
      }

      if (activeChat && message.conversationId === activeChat.id) {
        setMessages(prev => {
          if (prev.some(m => m.id === message.id)) return prev;
          return [...prev, message];
        });
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      }
      
      setConversations(prev => prev.map(c => {
        if (c.id === message.conversationId) {
          return { 
            ...c, 
            lastMessage: message.content || 'Sent a photo', 
            updatedAt: new Date().toISOString(),
            unreadCount: (c.unreadCount || 0) + (message.senderId !== user.id && (!activeChat || activeChat.id !== c.id) ? 1 : 0)
          };
        }
        return c;
      }));
    });

    socket.on('typing_start', ({ conversationId, userId: typistId }) => {
      if (activeChat?.id === conversationId && typistId !== user.id) {
        setIsTyping(true);
      }
    });

    socket.on('typing_stop', ({ conversationId, userId: typistId }) => {
      if (activeChat?.id === conversationId && typistId !== user.id) {
        setIsTyping(false);
      }
    });

    socket.on('message_deleted', (messageId) => {
      setMessages(prev => prev.filter(m => m.id !== messageId));
    });
    
    socket.on('message_deleted_everyone', (messageId) => {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, content: '', isDeletedForEveryone: true } : m));
    });

    socket.on('chat_cleared', () => {
      setMessages([]);
    });

    socket.on('message_status_update', ({ messageId, status }) => {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, status } : m));
    });

    return () => {
      socket.off('new_message_request');
      socket.off('conversation_updated');
      socket.off('new_message');
      socket.off('typing_start');
      socket.off('typing_stop');
      socket.off('message_deleted');
      socket.off('message_deleted_everyone');
      socket.off('chat_cleared');
      socket.off('message_status_update');
    };
  }, [socket, activeChat, user]);

  // Handle active chat selection
  useEffect(() => {
    if (!activeChat) return;

    const fetchMessages = async () => {
      setIsMessagesLoading(true);
      try {
        const res = await api.get(`/conversations/${activeChat.id}/messages`);
        
        // Filter out messages deleted for me, and also don't duplicate optimistic messages that have been returned by API
        const validMessages = res.data.messages.filter(m => !(m.deletedBy && m.deletedBy.includes(user.id)));
        setMessages(validMessages);
        
        // Reset unread count for this conversation
        setConversations(prev => prev.map(c => c.id === activeChat.id ? { ...c, unreadCount: 0 } : c));
        
        // Mark received messages as READ
        const unreadIds = validMessages.filter(m => m.senderId !== user.id && m.status !== 'READ').map(m => m.id);
        for (const msgId of unreadIds) {
          api.put(`/conversations/${activeChat.id}/messages/${msgId}/status`, { status: 'READ' }).catch(() => {});
        }
        
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'auto' }), 100);
      } catch (error) {
        toast.error('Failed to load messages');
      } finally {
        setIsMessagesLoading(false);
      }
    };

    fetchMessages();
    socket?.emit('join_conversation', activeChat.id);

    return () => {
      socket?.emit('leave_conversation', activeChat.id);
    };
  }, [activeChat, socket]);

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    
    if (activeChat && socket) {
      socket.emit('typing_start', { conversationId: activeChat.id, userId: user.id });
      
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing_stop', { conversationId: activeChat.id, userId: user.id });
      }, 1500);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat) return;

    const messageContent = newMessage;
    setNewMessage('');
    socket?.emit('typing_stop', { conversationId: activeChat.id, userId: user.id });

    // Optimistic UI update
    const tempId = `temp_${Date.now()}`;
    const tempMessage = {
      id: tempId,
      conversationId: activeChat.id,
      senderId: user.id,
      content: messageContent,
      status: 'SENT',
      createdAt: new Date().toISOString(),
      sender: user
    };
    
    setMessages(prev => [...prev, tempMessage]);
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

    try {
      const res = await api.post(`/conversations/${activeChat.id}/messages`, { content: messageContent });
      const realMessage = res.data.message;
      setMessages(prev => prev.map(m => m.id === tempId ? realMessage : m));
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to send message');
      setMessages(prev => prev.filter(m => m.id !== tempId));
    }
  };

  const handleUpdateStatus = async (conversationId, status) => {
    try {
      const res = await api.put(`/conversations/${conversationId}/status`, { status });
      const updated = res.data.conversation;
      setConversations(prev => prev.map(c => c.id === updated.id ? { ...updated, unreadCount: c.unreadCount } : c));
      if (activeChat?.id === updated.id) setActiveChat({ ...updated, unreadCount: activeChat.unreadCount });
      toast.success(status === 'ACCEPTED' ? (activeChat?.status?.startsWith('BLOCKED') ? 'User unblocked' : 'Request accepted!') : 'User blocked');
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDeleteConversation = async (conversationId) => {
    try {
      await api.delete(`/conversations/${conversationId}`);
      setConversations(prev => prev.filter(c => c.id !== conversationId));
      if (activeChat?.id === conversationId) setActiveChat(null);
      toast.success('Conversation deleted');
    } catch (error) {
      toast.error('Failed to delete conversation');
    }
  };

  const handleClearHistory = async (conversationId) => {
    try {
      await api.delete(`/conversations/${conversationId}/messages`);
      setMessages([]);
      toast.success('Chat history cleared');
    } catch (error) {
      toast.error('Failed to clear chat history');
    }
  };

  const handleDeleteMessage = async (messageId, type = 'ME') => {
    try {
      await api.delete(`/conversations/${activeChat.id}/messages/${messageId}?type=${type}`);
      if (type === 'ME') {
        setMessages(prev => prev.filter(m => m.id !== messageId));
      } else {
        setMessages(prev => prev.map(m => m.id === messageId ? { ...m, content: '', isDeletedForEveryone: true } : m));
      }
      setDeleteMessageModal(null);
    } catch (error) {
      toast.error('Failed to delete message');
    }
  };

  const filteredConversations = conversations.filter(c => {
    const otherUser = c.user1Id === user?.id ? c.user2 : c.user1;
    if (!otherUser || !otherUser.fullName) return false;
    return otherUser.fullName.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <>
      <div className="flex h-[calc(100vh-8rem)] bg-white dark:bg-[#1E293B] rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
        
        {/* Sidebar: Conversation List */}
        {isConversationsLoading ? (
          <ChatSidebarSkeleton />
        ) : (
          <div className="w-80 border-r border-zinc-200 dark:border-zinc-800 flex flex-col">
            <div className="p-4 border-b border-zinc-200 dark:border-zinc-800">
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white mb-4">Messages</h2>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-zinc-100 dark:bg-zinc-900/50 border-none rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {filteredConversations.map(conv => {
                const isMeUser1 = conv.user1Id === user?.id;
                const otherUser = isMeUser1 ? conv.user2 : conv.user1;
                const isPendingForMe = conv.status === 'PENDING' && !isMeUser1; // I am the receiver

                return (
                  <button
                    key={conv.id}
                    onClick={() => setActiveChat(conv)}
                    className={`w-full p-4 flex items-start gap-3 text-left transition-colors border-b border-zinc-100 dark:border-zinc-800/50 ${
                      activeChat?.id === conv.id 
                        ? 'bg-blue-50 dark:bg-blue-500/10' 
                        : conv.unreadCount > 0 
                          ? 'bg-blue-50/50 dark:bg-blue-900/20 hover:bg-blue-100/50 dark:hover:bg-blue-900/30' 
                          : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <div className="relative">
                      {otherUser?.avatarUrl ? (
                        <img src={otherUser.avatarUrl} alt="" className="w-10 h-10 rounded-full object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center">
                          <User className="w-5 h-5 text-zinc-500" />
                        </div>
                      )}
                      {/* Online Status */}
                      {onlineUsers.has(otherUser?.id) && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-[#1E293B] rounded-full"></div>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline mb-1">
                        <h3 className="font-semibold text-zinc-900 dark:text-white truncate">
                          {otherUser?.fullName || 'Anonymous User'}
                        </h3>
                      </div>
                      {isPendingForMe ? (
                        <p className="text-xs text-blue-500 font-medium">New message request</p>
                      ) : (
                        <p className={`text-sm truncate ${conv.unreadCount > 0 ? 'text-zinc-900 dark:text-white font-medium' : 'text-zinc-500'}`}>
                          {conv.lastMessage || 'No messages yet'}
                        </p>
                      )}
                    </div>
                    {conv.unreadCount > 0 && (
                      <div className="w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold shrink-0">
                        {conv.unreadCount}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-zinc-50 dark:bg-zinc-900/20">
        {activeChat ? (
          <>
            {isMessagesLoading ? (
              <ChatMessagesSkeleton />
            ) : (
              <>
                {/* Chat Header */}
                <div className="h-16 px-6 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-white dark:bg-[#1E293B]">
                  <div className="flex items-center gap-3">
                    {activeChat[activeChat.user1Id === user.id ? 'user2' : 'user1'].avatarUrl ? (
                      <img src={activeChat[activeChat.user1Id === user.id ? 'user2' : 'user1'].avatarUrl} className="w-8 h-8 rounded-full" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center">
                        <User className="w-4 h-4 text-zinc-500" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-semibold text-zinc-900 dark:text-white">
                        {activeChat[activeChat.user1Id === user.id ? 'user2' : 'user1'].fullName}
                      </h3>
                      {(() => {
                        const otherUserId = activeChat[activeChat.user1Id === user.id ? 'user2' : 'user1']?.id;
                        const isOnline = onlineUsers.has(otherUserId);
                        return <p className={`text-xs ${isOnline ? 'text-green-500' : 'text-zinc-400'}`}>{isOnline ? 'Online' : 'Offline'}</p>;
                      })()}
                    </div>
                  </div>

                  {/* Chat Actions */}
                  {(() => {
                    const isBlocker = (activeChat.status === 'BLOCKED_BY_USER1' && activeChat.user1Id === user.id) || 
                                      (activeChat.status === 'BLOCKED_BY_USER2' && activeChat.user2Id === user.id);
                    const isBlockedByOther = (activeChat.status === 'BLOCKED_BY_USER1' && activeChat.user2Id === user.id) || 
                                             (activeChat.status === 'BLOCKED_BY_USER2' && activeChat.user1Id === user.id);

                    return (
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setShowClearConfirm(true)}
                          className="p-2 text-zinc-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                          title="Clear Chat History"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                        <button 
                          onClick={() => {
                            if (isBlocker) {
                              handleUpdateStatus(activeChat.id, 'ACCEPTED');
                            } else if (!isBlockedByOther) {
                              handleUpdateStatus(activeChat.id, 'BLOCKED_BY_USER1'); // Backend automatically fixes it to USER1 or USER2
                            }
                          }}
                          disabled={isBlockedByOther}
                          className={`p-2 rounded-lg transition-colors ${isBlocker ? 'text-red-500 bg-red-50 dark:bg-red-500/10' : 'text-zinc-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10'} ${isBlockedByOther ? 'opacity-50 cursor-not-allowed' : ''}`}
                          title={isBlocker ? "Unblock User" : (isBlockedByOther ? "You are blocked" : "Block User")}
                        >
                          <Ban className="w-5 h-5" />
                        </button>
                      </div>
                    );
                  })()}
                </div>

                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {activeChat.status === 'PENDING' && activeChat.user2Id === user.id && (
                <div className="flex flex-col items-center justify-center p-6 bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-700 max-w-md mx-auto my-8">
                  <ShieldAlert className="w-12 h-12 text-blue-500 mb-4" />
                  <h4 className="text-lg font-semibold text-zinc-900 dark:text-white mb-2">Message Request</h4>
                  <p className="text-sm text-zinc-500 text-center mb-6">
                    {activeChat.user1.fullName} wants to connect with you. Accepting this request will allow them to send you messages.
                  </p>
                  <div className="flex gap-3 w-full">
                    <button
                      onClick={() => handleDeleteConversation(activeChat.id)}
                      className="flex-1 py-2 px-4 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 font-medium transition-colors"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(activeChat.id, 'ACCEPTED')}
                      className="flex-1 py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                    >
                      Accept
                    </button>
                  </div>
                </div>
              )}

              {messages.map((msg, i) => {
                const isMe = msg.senderId === user.id;
                const isDeleted = msg.isDeletedForEveryone;
                
                return (
                  <div key={msg.id} className={`flex group ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] rounded-2xl px-4 py-2 relative ${
                      isMe 
                        ? (isDeleted ? 'bg-blue-600/50 text-blue-100 italic rounded-br-none' : 'bg-blue-600 text-white rounded-br-none') 
                        : (isDeleted ? 'bg-white/50 dark:bg-zinc-800/50 text-zinc-500 italic rounded-bl-none border border-zinc-100 dark:border-zinc-700' : 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-bl-none border border-zinc-100 dark:border-zinc-700')
                    }`}>
                      <p>{isDeleted ? 'This message was deleted' : msg.content}</p>
                      
                      <div className={`flex items-center justify-end gap-1 mt-1 ${isMe ? 'text-blue-100' : 'text-zinc-400'}`}>
                        <span className="text-[10px]">
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {isMe && !isDeleted && (
                          <span className="ml-1">
                            {msg.status === 'SENT' && <Check className="w-3 h-3 opacity-70" />}
                            {msg.status === 'DELIVERED' && <CheckCheck className="w-3 h-3 opacity-70" />}
                            {msg.status === 'READ' && <CheckCheck className="w-3 h-3 text-emerald-300" />}
                          </span>
                        )}
                      </div>
                      
                      {!isDeleted && (
                        <button
                          onClick={() => setDeleteMessageModal(msg)}
                          className={`absolute top-1/2 -translate-y-1/2 p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-full opacity-0 group-hover:opacity-100 transition-all ${isMe ? '-left-10' : '-right-10'}`}
                          title="Delete message"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 rounded-2xl rounded-bl-none px-4 py-3 flex gap-1">
                    <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            {(activeChat.status === 'ACCEPTED' || activeChat.user1Id === user.id) && !activeChat.status.startsWith('BLOCKED') && (
              <div className="p-4 bg-white dark:bg-[#1E293B] border-t border-zinc-200 dark:border-zinc-800">
                <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                  <button type="button" className="p-2 text-zinc-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-full transition-colors">
                    <ImageIcon className="w-5 h-5" />
                  </button>
                  <input
                    type="text"
                    value={newMessage}
                    onChange={handleTyping}
                    placeholder="Type a message..."
                    className="flex-1 bg-zinc-100 dark:bg-zinc-900/50 border-none rounded-full px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                  />
                  <button 
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
            
            {activeChat.status.startsWith('BLOCKED') && (
              <div className="p-4 bg-zinc-50 dark:bg-zinc-900/50 border-t border-zinc-200 dark:border-zinc-800 text-center">
                <p className="text-sm text-zinc-500">You cannot reply to this conversation.</p>
              </div>
            )}
              </>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-zinc-500">
            <MessageSquare className="w-16 h-16 text-zinc-300 dark:text-zinc-700 mb-4" />
            <h3 className="text-xl font-medium text-zinc-900 dark:text-white mb-2">Your Messages</h3>
            <p>Select a conversation or search for a user to start chatting.</p>
          </div>
        )}
      </div>
      </div>
      
      {/* Clear History Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl shadow-xl max-w-sm w-full mx-4 border border-zinc-200 dark:border-zinc-800">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-2">Clear Chat History?</h3>
            <p className="text-zinc-500 text-sm mb-6">Are you sure you want to delete all messages in this conversation? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowClearConfirm(false)} 
                className="flex-1 py-2 rounded-lg font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 dark:text-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => { handleClearHistory(activeChat.id); setShowClearConfirm(false); }} 
                className="flex-1 py-2 rounded-lg font-medium text-white bg-red-600 hover:bg-red-700 transition-colors"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Message Modal */}
      {deleteMessageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl shadow-xl max-w-sm w-full mx-4 border border-zinc-200 dark:border-zinc-800">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-2">Delete Message?</h3>
            <p className="text-zinc-500 text-sm mb-6">Choose how you want to delete this message.</p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={() => handleDeleteMessage(deleteMessageModal.id, 'ME')} 
                className="w-full py-2 rounded-lg font-medium text-white bg-zinc-600 hover:bg-zinc-700 transition-colors"
              >
                Delete for me
              </button>
              {deleteMessageModal.senderId === user.id && (
                <button 
                  onClick={() => handleDeleteMessage(deleteMessageModal.id, 'EVERYONE')} 
                  className="w-full py-2 rounded-lg font-medium text-white bg-red-600 hover:bg-red-700 transition-colors"
                >
                  Delete for everyone
                </button>
              )}
              <button 
                onClick={() => setDeleteMessageModal(null)} 
                className="w-full py-2 rounded-lg font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 dark:text-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
