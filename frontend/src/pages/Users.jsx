import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, User, Briefcase, MessageSquare } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useUsers } from '../services/queries';
import useAuthStore from '../store/useAuthStore';
import api from '../services/api';
import toast from 'react-hot-toast';
import { UserCardSkeleton } from '../components/ui/Skeletons';

export default function Users() {
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const { user: currentUser } = useAuthStore();
  const navigate = useNavigate();

  const { data, isLoading } = useUsers(searchQuery, page);

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
    setPage(1);
  };

  const handleMessage = async (e, userId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!currentUser) {
      toast.error('Please login to send messages');
      return;
    }
    try {
      await api.post('/conversations', { receiverId: userId });
      navigate('/chat');
    } catch (err) {
      toast.error('Failed to start conversation');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div className="text-center space-y-4 max-w-2xl mx-auto mb-12">
        <motion.h1 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl md:text-5xl font-black text-zinc-900 dark:text-white tracking-tight"
        >
          DevFlow Community
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-lg text-zinc-500 dark:text-zinc-400"
        >
          Connect with developers, find mentors, and collaborate on projects.
        </motion.p>
      </div>

      <div className="relative max-w-2xl mx-auto mb-12">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-zinc-400" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={handleSearch}
          placeholder="Search by name, email, or designation..."
          className="block w-full pl-11 pr-4 py-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-zinc-900 dark:text-white focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-lg shadow-sm"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <UserCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {data?.users?.map((user) => (
              <Link to={`/profile/${user.id}`} key={user.id}>
                <motion.div 
                  whileHover={{ y: -4, scale: 1.02 }}
                  className="bg-white dark:bg-zinc-950 rounded-2xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm hover:shadow-xl hover:shadow-blue-500/5 transition-all h-full flex flex-col relative group overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  
                  <div className="relative z-10 flex flex-col items-center text-center">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.fullName} className="w-20 h-20 rounded-full object-cover mb-4 ring-4 ring-white dark:ring-zinc-950 shadow-md" />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-4 ring-4 ring-white dark:ring-zinc-950 shadow-md">
                        <User className="w-10 h-10 text-zinc-400" />
                      </div>
                    )}
                    
                    <h3 className="font-bold text-lg text-zinc-900 dark:text-white truncate w-full">
                      {user.fullName || 'Anonymous'}
                    </h3>
                    
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-1 h-5">
                      {user.designation || 'Member'}
                    </p>
                  </div>

                  <div className="relative z-10 mt-4 space-y-2">
                    {user.company && (
                      <div className="flex items-center justify-center text-xs text-zinc-500 gap-1.5 truncate">
                        <Briefcase className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{user.company}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-center text-xs text-zinc-500 gap-1.5 truncate">
                      <span className="font-semibold text-blue-600 dark:text-blue-400">{user.reputation}</span>
                      <span>Reputation</span>
                    </div>
                  </div>

                  <div className="relative z-10 mt-auto pt-6 w-full opacity-0 group-hover:opacity-100 transition-opacity translate-y-4 group-hover:translate-y-0 duration-300">
                    {currentUser?.id !== user.id && (
                      <button 
                        onClick={(e) => handleMessage(e, user.id)}
                        className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-colors shadow-lg shadow-blue-500/25"
                      >
                        <MessageSquare className="w-4 h-4" />
                        Message
                      </button>
                    )}
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>

          {data?.totalPages > 1 && (
            <div className="flex justify-center mt-8 gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 disabled:opacity-50 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Previous
              </button>
              <button
                disabled={page === data.totalPages}
                onClick={() => setPage(p => p + 1)}
                className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 disabled:opacity-50 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Next
              </button>
            </div>
          )}
          
          {data?.users?.length === 0 && (
            <div className="text-center py-20 text-zinc-500">
              No users found matching your search.
            </div>
          )}
        </>
      )}
    </div>
  );
}
