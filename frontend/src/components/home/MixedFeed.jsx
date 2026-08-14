import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import QuestionCard from '../questions/QuestionCard';
import ArticleCard from '../articles/ArticleCard';
import { QuestionCardSkeleton } from '../ui/Skeletons';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

export default function MixedFeed({ status, error, items, hasNextPage, fetchNextPage, isFetchingNextPage, isFetching, onArticleClick }) {
  if (status === 'error') {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="p-4 mb-8 bg-red-50/80 dark:bg-red-900/20 backdrop-blur-md text-red-600 dark:text-red-400 rounded-xl border border-red-100/50 dark:border-red-900/50"
      >
        {error?.message || 'Failed to load feed'}
      </motion.div>
    );
  }

  if (status === 'pending') {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <QuestionCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-12 text-zinc-500 dark:text-zinc-400">
        No recommendations yet. Start interacting with content!
      </div>
    );
  }

  return (
    <>
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-4"
      >
        {items.map((feedItem, idx) => (
          <motion.div key={feedItem.item?.id || feedItem.item?._id || idx} variants={itemVariants}>
            {feedItem.itemType === 'QUESTION' ? (
              <QuestionCard question={feedItem.item} />
            ) : (
              <ArticleCard 
                article={feedItem.item} 
                onClick={() => onArticleClick && onArticleClick(feedItem.item)} 
              />
            )}
          </motion.div>
        ))}
      </motion.div>

      {hasNextPage && (
        <div className="mt-8 flex justify-center">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage || isFetching}
            className="px-6 py-3 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md border border-zinc-200/50 dark:border-zinc-800/50 rounded-xl font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100/50 dark:hover:bg-zinc-800/50 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
          >
            {isFetchingNextPage ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading more...
              </>
            ) : (
              'Load More Content'
            )}
          </motion.button>
        </div>
      )}
      
      {!hasNextPage && items.length > 0 && (
        <div className="mt-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
          You've reached the end!
        </div>
      )}
    </>
  );
}
