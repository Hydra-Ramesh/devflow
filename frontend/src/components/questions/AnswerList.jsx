import { motion, AnimatePresence } from 'framer-motion';
import AnswerCard from '../answers/AnswerCard';

export default function AnswerList({ answers, onAskAI, aiLoading }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.2 }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
          {answers.length} {answers.length === 1 ? 'Answer' : 'Answers'}
        </h2>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onAskAI}
          disabled={aiLoading}
          className="inline-flex items-center justify-center px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-medium hover:from-purple-700 hover:to-indigo-700 transition-colors shadow-lg shadow-purple-500/25 disabled:opacity-50"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          {aiLoading ? 'Asking AI...' : 'Ask DevFlow AI'}
        </motion.button>
      </div>
      
      <div className="space-y-6">
        <AnimatePresence mode="popLayout">
          {answers.map((answer, index) => (
            <motion.div
              key={answer.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: index * 0.1, type: 'spring', stiffness: 300, damping: 25 }}
            >
              <AnswerCard answer={answer} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
