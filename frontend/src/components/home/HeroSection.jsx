import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { motion } from 'framer-motion';

export default function HeroSection() {
  return (
    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4"
    >
      <div>
        <h1 className="text-4xl font-extrabold text-zinc-900 dark:text-white tracking-tight">Top Questions</h1>
        <p className="text-zinc-500 dark:text-zinc-400 mt-2 text-lg">Explore the latest discussions from the community</p>
      </div>
      <Link to="/ask">
        <motion.div 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="inline-flex items-center justify-center px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-colors shadow-lg shadow-blue-500/25"
        >
          <Plus className="w-5 h-5 mr-2" />
          Ask Question
        </motion.div>
      </Link>
    </motion.div>
  );
}
