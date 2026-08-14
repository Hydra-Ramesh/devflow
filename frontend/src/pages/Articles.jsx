import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Plus, X, Upload, Eye, Clock, User, Sparkles, Edit2, Image as ImageIcon, ThumbsUp, ThumbsDown, Hash, BookOpen } from 'lucide-react';
import MarkdownPreview from '../components/editor/MarkdownPreview';
import api from '../services/api';
import useAuthStore from '../store/useAuthStore';
import { ArticleCardSkeleton } from '../components/ui/Skeletons';
import toast from 'react-hot-toast';
import { useArticles } from '../services/queries';
import { useQueryClient } from '@tanstack/react-query';
import RichTextEditor from '../components/editor/RichTextEditor';
import { useSearchParams } from 'react-router-dom';
import FilterBar from '../components/home/FilterBar';

export default function Articles() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [isWriting, setIsWriting] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [relatedArticles, setRelatedArticles] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [learningPath, setLearningPath] = useState(null);
  const [loadingPath, setLoadingPath] = useState(false);
  const [userVotes, setUserVotes] = useState({});
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filter, setFilter] = useState('foryou');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data: articles = [], isLoading } = useArticles(debouncedSearch, filter);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const initArticleFromUrl = async () => {
      const articleIdFromUrl = searchParams.get('id');
      if (articleIdFromUrl && articles.length > 0) {
        let articleToOpen = articles.find(a => String(a.id) === articleIdFromUrl || String(a._id) === articleIdFromUrl);
        
        if (!articleToOpen) {
          try {
            const res = await api.get(`/articles/${articleIdFromUrl}`);
            articleToOpen = res.data?.article || res.data;
          } catch (e) {
            console.error('Failed to fetch article from URL', e);
          }
        }
        
        if (articleToOpen) {
          handleArticleClick(articleToOpen);
        }
        
        searchParams.delete('id');
        setSearchParams(searchParams, { replace: true });
      }
    };
    
    initArticleFromUrl();
  }, [searchParams, articles, setSearchParams]);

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

  const handleEditArticle = (article) => {
    setEditingArticleId(article.id);
    setTitle(article.title);
    setContent(article.content);
    setTags(article.tags ? article.tags.join(', ') : '');
    setIsWriting(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleArticleClick = async (article) => {
    setSelectedArticle(article);
    setLoadingRelated(true);
    setRelatedArticles([]);
    setLearningPath(null);
    try {
      const res = await api.get(`/recommendations/similar/${article.id}`);
      setRelatedArticles(res.data.articles || []);
    } catch (err) {
      console.error('Failed to fetch related articles', err);
    } finally {
      setLoadingRelated(false);
    }
  };

  const handleGeneratePath = async () => {
    setLoadingPath(true);
    setLearningPath(null);
    try {
      const res = await api.get(`/recommendations/learning-path/${selectedArticle.id}`);
      setLearningPath(res.data.learningPath);
    } catch(e) {
      toast.error('Failed to generate learning path');
    } finally {
      setLoadingPath(false);
    }
  };

  const handleCurriculumStepClick = async (step) => {
    if (!step || !step.articleId) {
      toast.error('This step does not have a valid article link');
      return;
    }

    const stepId = String(step.articleId).trim();
    window.open(`/articles?id=${stepId}`, '_blank');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return toast.error('Please fill in all fields');
    
    setIsSubmitting(true);
    const parsedTags = tags.split(',').map(t => t.trim()).filter(Boolean);

    try {
      if (editingArticleId) {
        await api.put(`/articles/${editingArticleId}`, { title, content, tags: parsedTags });
        toast.success('Article updated successfully!');
      } else {
        await api.post('/articles', { title, content, tags: parsedTags });
        toast.success('Article submitted for review!');
      }
      setIsWriting(false);
      setTitle('');
      setContent('');
      setTags('');
      queryClient.invalidateQueries({ queryKey: ['articles'] });
    } catch (error) {
      toast.error(editingArticleId ? 'Failed to update article' : 'Failed to submit article');
    } finally {
      setIsSubmitting(false);
    }
  };

  const cancelWriting = () => {
    setIsWriting(false);
    setEditingArticleId(null);
    setTitle('');
    setContent('');
    setTags('');
  };

  const handleVote = async (articleId, voteType, e) => {
    e.stopPropagation();
    try {
      const res = await api.post(`/articles/${articleId}/vote`, { voteType });
      // Invalidate to refresh the list, or optimistically update
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      setUserVotes(prev => ({ ...prev, [articleId]: res.data.userVote }));
    } catch (err) {
      console.error('Vote failed', err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight mb-2">
            Articles & Insights
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400">
            Share your knowledge with the DevFlow community.
          </p>
        </div>
        {!isWriting && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setEditingArticleId(null);
              setTitle('');
              setContent('');
              setTags('');
              setIsWriting(true);
            }}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all shadow-lg shadow-blue-500/25"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Write Article</span>
          </motion.button>
        )}
      </div>

      <AnimatePresence>
        {isWriting && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-8"
          >
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 relative">
              <button 
                onClick={cancelWriting}
                className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
              >
                <X className="w-5 h-5" />
              </button>
              
              <h2 className="text-xl font-bold text-zinc-900 dark:text-white mb-6">
                {editingArticleId ? 'Edit Article' : 'Write a new article'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter article title..."
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 outline-none transition-all dark:text-white"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Content</label>
                  <RichTextEditor value={content} onChange={setContent} />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Tags</label>
                  <input
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="e.g. react, nodejs (comma separated)"
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 outline-none transition-all dark:text-white"
                  />
                  <p className="text-xs text-zinc-500 mt-1">Add up to 5 tags describing your article</p>
                </div>
                
                <div className="flex justify-end pt-4 gap-3">
                    <button
                      type="button"
                      onClick={cancelWriting}
                      className="px-6 py-2 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg font-medium transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
                    >
                      {isSubmitting ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <Upload className="w-4 h-4" />
                          Submit for Review
                        </>
                      )}
                    </button>
                  </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <FilterBar
        searchInput={searchInput}
        setSearchInput={setSearchInput}
        filter={filter}
        setFilter={setFilter}
        placeholder="Search articles..."
        options={['foryou', 'newest', 'frequent']}
      />

      <div className="space-y-6">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {[...Array(6)].map((_, i) => (
              <ArticleCardSkeleton key={i} />
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="text-center py-12 text-zinc-500">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No articles published yet.</p>
          </div>
        ) : (
          articles.map((article) => (
            <motion.article 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={article.id} 
              className="group relative bg-white/70 dark:bg-zinc-950/70 backdrop-blur-md border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:shadow-blue-500/5 transition-all overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/10 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              
              <div className="relative z-10 flex items-center gap-3 mb-4">
                {article.author.avatarUrl ? (
                  <img src={article.author.avatarUrl} alt="" className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                    <User className="w-5 h-5 text-zinc-400" />
                  </div>
                )}
                <div>
                  <h3 className="font-medium text-zinc-900 dark:text-white">{article.author.fullName}</h3>
                  <p className="text-xs text-zinc-500">{article.author.designation || 'Member'}</p>
                </div>
                <div className="ml-auto flex items-center gap-2 text-xs text-zinc-500">
                  <Clock className="w-4 h-4" />
                  {new Date(article.createdAt).toLocaleDateString()}
                </div>
              </div>
              
              <h2 
                onClick={() => handleArticleClick(article)}
                className="relative z-10 text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 hover:from-blue-500 hover:to-indigo-500 mb-3 cursor-pointer transition-all leading-tight"
              >
                {article.title}
              </h2>
              
              <div className="relative z-10 prose prose-zinc dark:prose-invert max-w-none line-clamp-3 mb-4 text-zinc-600 dark:text-zinc-300">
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
              
              <div className="relative z-10 flex justify-between items-center text-sm text-zinc-500">
                <div className="flex gap-4 items-center">
                  <button onClick={(e) => handleVote(article.id, 'upvote', e)} className={`flex items-center gap-1 transition-colors ${userVotes[article.id] === 1 ? 'text-green-500' : 'hover:text-green-500'}`}>
                    <ThumbsUp className="w-4 h-4" /> {article.upvotes || 0}
                  </button>
                  <button onClick={(e) => handleVote(article.id, 'downvote', e)} className={`flex items-center gap-1 transition-colors ${userVotes[article.id] === -1 ? 'text-red-500' : 'hover:text-red-500'}`}>
                    <ThumbsDown className="w-4 h-4" /> {article.downvotes || 0}
                  </button>
                  <span className="flex items-center gap-1.5 ml-2">
                    <Eye className="w-4 h-4" />
                    {article.viewCount || 0} Views
                  </span>
                </div>
                
                {user?.id === article.authorId && (
                  <button
                    onClick={() => handleEditArticle(article)}
                    className="flex items-center gap-1 hover:text-blue-500 transition-colors"
                  >
                    <Edit2 className="w-4 h-4" /> Edit
                  </button>
                )}
              </div>
            </motion.article>
          ))
        )}
      </div>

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
                    {selectedArticle.author?.avatarUrl ? (
                      <img src={selectedArticle.author.avatarUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                        <User className="w-4 h-4 text-zinc-400" />
                      </div>
                    )}
                    <div>
                      <span className="text-sm font-medium text-zinc-900 dark:text-white block">
                        {selectedArticle.author?.fullName || 'Anonymous'}
                      </span>
                      <span className="text-xs text-zinc-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(selectedArticle.createdAt).toLocaleDateString()}
                      </span>
                    </div>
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
                  
                  <div className="mt-8 pt-8 border-t border-zinc-200 dark:border-zinc-800">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                          <BookOpen className="w-5 h-5 text-blue-500" />
                          AI Learning Path
                        </h3>
                        <p className="text-sm text-zinc-500">Generate a custom curriculum based on this topic.</p>
                      </div>
                      <button 
                        onClick={handleGeneratePath}
                        disabled={loadingPath}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {loadingPath ? (
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : <Sparkles className="w-4 h-4" />}
                        Generate Curriculum
                      </button>
                    </div>

                    {learningPath && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className="bg-zinc-50 dark:bg-zinc-900 rounded-xl p-6 border border-zinc-200 dark:border-zinc-800"
                      >
                        <h4 className="text-lg font-bold text-zinc-900 dark:text-white mb-2">{learningPath.title}</h4>
                        <p className="text-zinc-600 dark:text-zinc-400 mb-6">{learningPath.description}</p>
                        <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-zinc-200 dark:before:via-zinc-700 before:to-transparent">
                          {learningPath.steps.map((step, idx) => (
                            <div key={idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                              <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white dark:border-zinc-900 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                                {idx + 1}
                              </div>
                              <div 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCurriculumStepClick(step);
                                }}
                                className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white dark:bg-zinc-800 p-4 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm cursor-pointer hover:border-blue-500/50 hover:shadow-md transition-all"
                              >
                                <div className="font-bold text-zinc-900 dark:text-white mb-1">{step.articleTitle}</div>
                                <div className="text-sm text-zinc-500 mb-3">{step.rationale}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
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
                          <span className="text-xs text-zinc-500">{rel.author?.fullName || rel.companySource}</span>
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
