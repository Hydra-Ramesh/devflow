import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Tag, Search, Hash } from 'lucide-react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

export default function Tags() {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTags = async () => {
      try {
        const res = await api.get('/tags');
        setTags(res.data.tags);
      } catch (error) {
        console.error('Failed to load tags:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTags();
  }, []);

  const filteredTags = tags.filter(tag => 
    tag.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto w-full space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2 mb-2">
            <Tag className="w-8 h-8 text-blue-500" />
            Tags
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            A tag is a keyword or label that categorizes your question or article with other, similar content.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Filter by tag name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all dark:text-white shadow-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
        </div>
      ) : filteredTags.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTags.map((tag, i) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              key={tag.name}
              onClick={() => navigate(`/?tag=${encodeURIComponent(tag.name)}`)}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 hover:border-blue-500/50 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="flex items-center gap-1 px-3 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 font-medium rounded-md text-sm transition-colors group-hover:bg-blue-100 dark:group-hover:bg-blue-900/40">
                  <Hash className="w-3.5 h-3.5" />
                  {tag.name}
                </span>
                <span className="text-xs text-zinc-500 font-medium">{tag.count} topics</span>
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 mb-2">
                Explore {tag.count} topics related to {tag.name}.
              </p>
              <div className="flex items-center gap-3 text-xs font-medium text-zinc-500 mt-auto pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <span>{tag.questionCount || 0} Questions</span>
                <span className="w-1 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700"></span>
                <span>{tag.articleCount || 0} Articles</span>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20">
          <Tag className="w-12 h-12 mx-auto text-zinc-300 dark:text-zinc-700 mb-3" />
          <h3 className="text-lg font-medium text-zinc-900 dark:text-white">No tags found</h3>
          <p className="text-zinc-500 mt-1">Try adjusting your search term.</p>
        </div>
      )}
    </div>
  );
}
