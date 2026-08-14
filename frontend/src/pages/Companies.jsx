import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Building2, Calendar, Eye, Search, X, ThumbsUp, ThumbsDown, Hash } from 'lucide-react';
import { CompanyCardSkeleton } from '../components/ui/Skeletons';
import api from '../services/api';
import toast from 'react-hot-toast';
import MarkdownPreview from '../components/editor/MarkdownPreview';
import useAuthStore from '../store/useAuthStore';
import { useCompanyArticles } from '../services/queries';
import FilterBar from '../components/home/FilterBar';

export default function Companies() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filter, setFilter] = useState('foryou');

  const [selectedArticle, setSelectedArticle] = useState(null);
  const [relatedArticles, setRelatedArticles] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [userVotes, setUserVotes] = useState({});
  const { user } = useAuthStore();

  useEffect(() => {
    const fetchUserVotes = async () => {
      if (!user) return;
      try {
        const res = await api.get('/articles/my-votes');
        setUserVotes(res.data.votes || {});
      } catch (err) {
        console.error('Failed to fetch user votes', err);
      }
    };
    fetchUserVotes();
  }, [user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data: articles = [], isLoading: loading } = useCompanyArticles(debouncedSearch, filter);

  const handleArticleClick = async (article) => {
    setSelectedArticle(article);
    setLoadingRelated(true);
    setRelatedArticles([]);
    try {
      const res = await api.get(`/recommendations/similar/${article.id}`);
      setRelatedArticles(res.data.articles || []);
    } catch (err) {
      console.error('Failed to fetch related articles', err);
    } finally {
      setLoadingRelated(false);
    }
  };

  const handleVote = async (articleId, voteType, e) => {
    e.stopPropagation();
    try {
      const res = await api.post(`/articles/${articleId}/vote`, { voteType });
      // Update local state
      setArticles(prev => prev.map(a => {
        if (a.id === articleId) {
          return { ...a, upvotes: res.data.upvotes, downvotes: res.data.downvotes };
        }
        return a;
      }));
      setUserVotes(prev => ({ ...prev, [articleId]: res.data.userVote }));
      if (selectedArticle && selectedArticle.id === articleId) {
        setSelectedArticle(prev => ({ ...prev, upvotes: res.data.upvotes, downvotes: res.data.downvotes }));
      }
    } catch (err) {
      console.error('Vote failed', err);
      toast.error('Vote failed');
    }
  };

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-blue-500" />
            Company Tech Blogs
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400 mt-1">
            Latest technological advancements and engineering updates from top tech companies.
          </p>
        </div>
      </div>

      <FilterBar
        searchInput={searchInput}
        setSearchInput={setSearchInput}
        filter={filter}
        setFilter={setFilter}
        placeholder="Search company blogs..."
        options={['foryou', 'newest', 'frequent']}
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <CompanyCardSkeleton key={i} />
          ))}
        </div>
      ) : articles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {articles.map((article, i) => (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              key={article.id}
              onClick={() => handleArticleClick(article)}
              className="group relative bg-white/70 dark:bg-zinc-950/70 backdrop-blur-md border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:shadow-blue-500/5 transition-all flex flex-col cursor-pointer overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/10 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              
              <div className="relative z-10 flex justify-between items-start mb-4">
                <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full text-xs font-medium">
                  {article.companySource}
                </span>
                <div className="flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                  <Calendar className="w-3 h-3" />
                  {new Date(article.createdAt).toLocaleDateString()}
                </div>
              </div>
              
              <h2 className="relative z-10 text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 hover:from-blue-500 hover:to-indigo-500 mb-2 line-clamp-2 transition-colors leading-tight">
                {article.title}
              </h2>
              
              <div className="relative z-10 text-zinc-600 dark:text-zinc-400 text-sm mb-4 line-clamp-3 prose dark:prose-invert prose-sm">
                <MarkdownPreview content={article.content} />
              </div>
              
              <div className="relative z-10 flex flex-wrap gap-2 mb-4">
                {article.tags?.map(tag => (
                  <span key={tag} className="flex items-center gap-1 px-2 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-md text-xs font-medium">
                    <Hash className="w-3 h-3" />
                    {tag}
                  </span>
                ))}
              </div>
              
              <div className="relative z-10 mt-auto pt-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
                <div className="flex gap-4">
                  <button onClick={(e) => handleVote(article.id, 'upvote', e)} className={`flex items-center gap-1 text-xs font-medium transition-colors ${userVotes[article.id] === 1 ? 'text-green-500' : 'text-zinc-500 hover:text-green-500'}`}>
                    <ThumbsUp className="w-4 h-4" /> {article.upvotes || 0}
                  </button>
                  <button onClick={(e) => handleVote(article.id, 'downvote', e)} className={`flex items-center gap-1 text-xs font-medium transition-colors ${userVotes[article.id] === -1 ? 'text-red-500' : 'text-zinc-500 hover:text-red-500'}`}>
                    <ThumbsDown className="w-4 h-4" /> {article.downvotes || 0}
                  </button>
                  <span className="flex items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400 ml-2">
                    <Eye className="w-4 h-4" />
                    {article.viewCount || 0} views
                  </span>
                </div>
                <span className="text-xs font-medium text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20 px-2 py-1 rounded-md">
                  AI Generated
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <Building2 className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-zinc-900 dark:text-white">No company blogs found</h3>
          <p className="text-zinc-500 dark:text-zinc-400 mt-1">Check back later for daily updates.</p>
        </div>
      )}

      <AnimatePresence>
        {selectedArticle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setSelectedArticle(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-3xl max-h-[90vh] z-10 flex flex-col"
            >
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl flex flex-col h-full max-h-[90vh]">
                <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center bg-zinc-50 dark:bg-zinc-900/50">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full text-sm font-medium">
                      {selectedArticle.companySource}
                    </span>
                    <span className="text-sm text-zinc-500 flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(selectedArticle.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <button
                    onClick={() => setSelectedArticle(null)}
                    className="p-2 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="p-6 overflow-y-auto custom-scrollbar flex-grow">
                  <h1 className="text-2xl md:text-3xl font-extrabold text-zinc-900 dark:text-white mb-4">
                    {selectedArticle.title}
                  </h1>
                  
                  <div className="flex flex-wrap gap-2 mb-8">
                    {selectedArticle.tags?.map(tag => (
                      <span key={tag} className="flex items-center gap-1 px-3 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-md text-sm font-medium">
                        <Hash className="w-4 h-4" />
                        {tag}
                      </span>
                    ))}
                  </div>
                  
                  <div className="prose prose-zinc dark:prose-invert max-w-none text-zinc-700 dark:text-zinc-300">
                    <MarkdownPreview content={selectedArticle.content} />
                  </div>
                </div>

                <div className="p-6 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
                  <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-4">Related Articles</h3>
                  {loadingRelated ? (
                    <div className="flex justify-center py-4">
                      <div className="w-6 h-6 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
                    </div>
                  ) : relatedArticles.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {relatedArticles.map(rel => (
                        <div key={rel.id} onClick={() => handleArticleClick(rel)} className="p-4 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl cursor-pointer hover:border-blue-500/50 transition-colors">
                          <h4 className="font-semibold text-zinc-900 dark:text-white line-clamp-1 mb-1">{rel.title}</h4>
                          <span className="text-xs text-zinc-500">{rel.companySource}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-zinc-500">No related articles found.</p>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
