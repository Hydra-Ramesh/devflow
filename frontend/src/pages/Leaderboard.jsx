import { motion } from 'framer-motion';
import { Trophy, Medal, Award, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLeaderboard } from '../services/queries';

export default function Leaderboard() {
  const { data, status, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useLeaderboard();

  const users = data?.pages.flatMap((page) => page) || [];

  if (status === 'pending') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 mt-24 space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="animate-pulse flex items-center gap-4 bg-white/50 dark:bg-zinc-900/50 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/20 dark:before:via-white/5 before:to-transparent">
            <div className="w-12 h-12 rounded-full bg-zinc-200 dark:bg-zinc-800"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-1/4"></div>
              <div className="h-3 bg-zinc-200 dark:bg-zinc-800 rounded w-1/3"></div>
            </div>
            <div className="w-16 h-8 bg-zinc-200 dark:bg-zinc-800 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="text-center text-red-500 py-10 bg-red-50 dark:bg-red-900/10 rounded-xl max-w-3xl mx-auto mt-10">
        {error.message || 'Failed to load leaderboard'}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="text-center mb-10">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', damping: 15 }}
          className="inline-flex justify-center items-center w-16 h-16 rounded-full bg-gradient-to-tr from-yellow-400 to-yellow-600 mb-4 shadow-lg shadow-yellow-500/20"
        >
          <Trophy className="w-8 h-8 text-white" />
        </motion.div>
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-white mb-2">Community Leaderboard</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Top contributors making an impact</p>
      </div>

      <div className="bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 shadow-xl overflow-hidden">
        <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-4 border-b border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-50/50 dark:bg-zinc-800/20 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
          <div className="col-span-1 text-center">Rank</div>
          <div className="col-span-5">Developer</div>
          <div className="col-span-3 text-center">Badges</div>
          <div className="col-span-3 text-right">Reputation</div>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
          {users.map((user, index) => (
            <motion.div 
              key={user.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-4 px-6 py-4 items-center hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors"
            >
              <div className="col-span-1 hidden sm:flex justify-center">
                {index === 0 && <Medal className="w-6 h-6 text-yellow-500" />}
                {index === 1 && <Medal className="w-6 h-6 text-zinc-400" />}
                {index === 2 && <Medal className="w-6 h-6 text-amber-600" />}
                {index > 2 && <span className="text-lg font-bold text-zinc-400 dark:text-zinc-500">#{index + 1}</span>}
              </div>

              <div className="col-span-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <span className="sm:hidden font-bold text-zinc-400">#{index + 1}</span>
                  <Link to={`/profile/${user.id}`}>
                    <img 
                      src={user.avatarUrl || `https://ui-avatars.com/api/?name=${user.fullName}&background=random`}
                      alt={user.fullName}
                      className="w-12 h-12 rounded-full ring-2 ring-white dark:ring-zinc-900 shadow-md"
                    />
                  </Link>
                  <div>
                    <Link to={`/profile/${user.id}`} className="font-semibold text-zinc-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors line-clamp-1">
                      {user.fullName}
                    </Link>
                    {(user.designation || user.company) && (
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1">
                        {user.designation} {user.company && `@ ${user.company}`}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="col-span-3 flex flex-wrap justify-start sm:justify-center gap-2">
                {user.badges?.slice(0, 3).map((badge, i) => (
                  <div key={i} className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/80 px-2 py-1 rounded-md text-xs" title={badge.description}>
                    <span>{badge.icon}</span>
                    <span className="hidden lg:inline text-zinc-600 dark:text-zinc-300 font-medium">{badge.name}</span>
                  </div>
                ))}
              </div>

              <div className="col-span-3 flex justify-end items-center gap-2">
                <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/20 px-3 py-1.5 rounded-lg">
                  <TrendingUp className="w-4 h-4" />
                  {user.reputation?.toLocaleString() || 0}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {users.length === 0 && (
          <div className="text-center py-12 text-zinc-500 dark:text-zinc-400">
            No users found on the leaderboard yet.
          </div>
        )}

        {hasNextPage && (
          <div className="p-4 border-t border-zinc-200/50 dark:border-zinc-800/50 text-center">
            <button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="px-6 py-2 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors text-sm font-medium disabled:opacity-50"
            >
              {isFetchingNextPage ? 'Loading...' : 'Load More'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
