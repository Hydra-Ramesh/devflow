import React from 'react';
import { motion } from 'framer-motion';
import { Rocket } from 'lucide-react';

export default function ComingSoon({ title }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-6"
      >
        <Rocket className="w-10 h-10 text-blue-600 dark:text-blue-400" />
      </motion.div>
      <h1 className="text-3xl font-bold text-zinc-900 dark:text-white mb-4">
        {title || 'Feature Coming Soon'}
      </h1>
      <p className="text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
        We're working hard to bring this feature to life. Check back later for updates!
      </p>
    </div>
  );
}
