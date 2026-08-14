import { Search, Filter, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';

export default function FilterBar({ 
  searchInput, 
  setSearchInput, 
  filter, 
  setFilter,
  placeholder = "Search questions...",
  options = ['foryou', 'newest', 'frequent', 'unanswered']
}) {
  const [isOpen, setIsOpen] = useState(false);

  const allFilters = [
    { id: 'foryou', label: 'For You' },
    { id: 'newest', label: 'Newest' },
    { id: 'frequent', label: 'Most Viewed' },
    { id: 'unanswered', label: 'Unanswered' },
  ];

  const filters = allFilters.filter(f => options.includes(f.id));

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="flex items-center gap-3 mb-8"
    >
      <div className="relative flex-grow max-w-xl">
        <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-zinc-400">
          <Search className="w-5 h-5" />
        </div>
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="w-full pl-12 px-4 py-3 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md border border-zinc-200/50 dark:border-zinc-800/50 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none text-zinc-900 dark:text-white shadow-sm"
          placeholder={placeholder}
        />
      </div>

      <div className="relative">
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(!isOpen)}
          className={`p-3 border rounded-xl flex items-center gap-2 transition-colors shadow-sm ${isOpen || filter !== 'newest' ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/50 text-blue-600 dark:text-blue-400' : 'border-zinc-200/50 dark:border-zinc-800/50 text-zinc-500 hover:bg-zinc-100/50 dark:hover:bg-zinc-800/50 bg-white/50 dark:bg-zinc-900/50'}`}
        >
          <Filter className="w-5 h-5" />
          <span className="text-sm font-medium hidden sm:block">
            {filters.find(f => f.id === filter)?.label || 'Filter'}
          </span>
        </motion.button>

        <AnimatePresence>
          {isOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 mt-2 w-48 z-50 bg-white dark:bg-zinc-900 rounded-xl shadow-xl border border-zinc-200/50 dark:border-zinc-800/50 overflow-hidden py-1"
              >
                {filters.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      setFilter(f.id);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between transition-colors ${filter === f.id ? 'bg-blue-50/50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium' : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'}`}
                  >
                    {f.label}
                    {filter === f.id && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
