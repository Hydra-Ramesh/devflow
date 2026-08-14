import { motion } from 'framer-motion';
import RichTextEditor from '../editor/RichTextEditor';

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

export default function QuestionForm({
  title,
  setTitle,
  content,
  setContent,
  tags,
  setTags,
  handleSubmit,
  loading,
  error
}) {
  return (
    <motion.form 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      onSubmit={handleSubmit} 
      className="space-y-6"
    >
      <motion.div variants={itemVariants} className="p-6 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-md rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 shadow-sm hover:shadow-md transition-shadow">
        <label className="block text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-1">
          Title
        </label>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-3">
          Be specific and imagine you're asking a question to another person.
        </p>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-4 py-3 bg-white/50 dark:bg-zinc-900/50 border border-zinc-200/50 dark:border-zinc-800/50 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none text-zinc-900 dark:text-white shadow-sm"
          placeholder="e.g. Is there an R function for finding the index of an element in a vector?"
          required
        />
      </motion.div>

      <motion.div variants={itemVariants} className="p-6 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-md rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 shadow-sm hover:shadow-md transition-shadow">
        <label className="block text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-1">
          What are the details of your problem?
        </label>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-3">
          Introduce the problem and expand on what you put in the title. Minimum 20 characters. Supports Markdown, Math, and code blocks.
        </p>
        <div className="rounded-xl overflow-hidden shadow-sm border border-zinc-200/50 dark:border-zinc-800/50 bg-white/50 dark:bg-zinc-900/50">
          <RichTextEditor 
            value={content}
            onChange={setContent}
            placeholder="Write your question details here..."
          />
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="p-6 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-md rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 shadow-sm hover:shadow-md transition-shadow">
        <label className="block text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-1">
          Tags
        </label>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-3">
          Add up to 5 tags to describe what your question is about (comma separated)
        </p>
        <input
          type="text"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          className="w-full px-4 py-3 bg-white/50 dark:bg-zinc-900/50 border border-zinc-200/50 dark:border-zinc-800/50 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none text-zinc-900 dark:text-white shadow-sm"
          placeholder="e.g. reactjs, javascript, arrays"
        />
      </motion.div>

      <motion.div variants={itemVariants} className="pt-4 flex items-center justify-between">
        {error ? <div className="text-red-500 font-medium px-4">{error}</div> : <div />}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          type="submit"
          disabled={loading}
          className="px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-colors shadow-lg shadow-blue-500/25 disabled:opacity-50"
        >
          {loading ? 'Posting...' : 'Post your question'}
        </motion.button>
      </motion.div>
    </motion.form>
  );
}
