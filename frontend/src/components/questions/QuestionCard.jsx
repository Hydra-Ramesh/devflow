import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, MessageCircle, Eye, Bookmark, Edit2, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import VoteWidget from '../shared/VoteWidget';
import MarkdownPreview from '../editor/MarkdownPreview';
import api from '../../services/api';
import useAuthStore from '../../store/useAuthStore';
import { useBookmarks } from '../../services/queries';
import toast from 'react-hot-toast';

export default function QuestionCard({ question, isDetail = false, onEdit, onDelete }) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { data: bookmarks } = useBookmarks(!!user);
  
  const isBookmarked = bookmarks?.some(b => b.id === question.id) || false;
  const [bookmarking, setBookmarking] = useState(false);

  // Just show a snippet if it's a feed view
  const safeContent = question.content || '';
  const previewContent = isDetail ? safeContent : (safeContent.substring(0, 200) + (safeContent.length > 200 ? '...' : ''));

  const handleBookmark = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please login to bookmark');
      return;
    }
    
    setBookmarking(true);
    try {
      await api.post('/users/bookmark', { questionId: question.id });
      // Instantly refresh bookmarks everywhere (feed, profile, etc)
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] });
      toast.success(isBookmarked ? 'Bookmark removed' : 'Question bookmarked!');
    } catch (err) {
      console.error('Failed to toggle bookmark', err);
      toast.error('Failed to toggle bookmark');
    } finally {
      setBookmarking(false);
    }
  };

  const CardWrapper = isDetail ? 'div' : motion.div;

  return (
    <CardWrapper 
      {...(!isDetail && {
        whileHover: { y: -4, scale: 1.01 },
        transition: { type: 'spring', stiffness: 400, damping: 25 }
      })}
      className="group relative flex gap-4 p-5 md:p-6 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-md rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 shadow-sm hover:shadow-xl hover:shadow-blue-500/5 transition-all overflow-hidden"
    >
      {/* Subtle hover gradient border effect */}
      {!isDetail && (
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/10 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      )}

      <div className="relative z-10 flex-shrink-0 pt-2">
        <VoteWidget 
          initialUpvotes={question.upvotes} 
          initialDownvotes={question.downvotes}
          entityType="question"
          entityId={question.id}
        />
      </div>
      
      <div className="relative z-10 flex-grow min-w-0">
        {isDetail ? (
          <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 mb-4 leading-tight tracking-tight">
            {question.title}
          </h1>
        ) : (
          <Link to={`/question/${question.id}`}>
            <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 hover:from-blue-500 hover:to-indigo-500 mb-3 leading-tight transition-all">
              {question.title}
            </h2>
          </Link>
        )}
        
        <div className="mb-5 prose prose-zinc dark:prose-invert max-w-none">
          <MarkdownPreview content={previewContent} />
        </div>

        <div className="flex flex-wrap items-center gap-y-4 justify-between mt-auto">
          <div className="flex flex-wrap gap-2">
            {question.tags?.map(tag => (
              <motion.span 
                key={tag} 
                whileHover={{ scale: 1.05 }}
                className="px-3 py-1 rounded-lg text-xs font-semibold bg-blue-50/50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300 border border-blue-200/50 dark:border-blue-800/50 cursor-pointer shadow-sm"
              >
                {tag}
              </motion.span>
            ))}
          </div>

          <div className="flex items-center space-x-4 text-xs font-medium text-zinc-500 dark:text-zinc-400 ml-auto bg-zinc-50/50 dark:bg-zinc-900/50 px-3 py-1.5 rounded-lg border border-zinc-200/50 dark:border-zinc-800/50">
            
            <div className="flex items-center space-x-2">
              {(() => {
                const authorId = question.author?.id || question.authorId;
                const authorName = question.author?.fullName || question.author?.full_name || 'Anonymous';
                const authorAvatar = question.author?.avatarUrl || question.author?.avatar_url || `https://ui-avatars.com/api/?name=${authorName}`;
                return (
                  <>
                    <Link to={authorId ? `/profile/${authorId}` : '#'}>
                      <motion.img 
                        whileHover={{ scale: 1.1 }}
                        src={authorAvatar} 
                        alt="author avatar" 
                        className="w-6 h-6 rounded-full border border-zinc-200 dark:border-zinc-700 shadow-sm"
                      />
                    </Link>
                    <Link to={authorId ? `/profile/${authorId}` : '#'} className="hover:text-blue-500 transition-colors">
                      {authorName}
                    </Link>
                  </>
                );
              })()}
              <span className="text-zinc-300 dark:text-zinc-700">|</span>
              <span>{new Date(question.created_at || question.createdAt).toLocaleDateString()}</span>
            </div>

            {isDetail && user?.id === question.authorId && (
              <div className="flex items-center space-x-3">
                {onEdit && (
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onEdit}
                    className="flex items-center space-x-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                    title="Edit Question"
                  >
                    <Edit2 className="w-4 h-4" />
                    <span className="hidden sm:inline text-xs">Edit</span>
                  </motion.button>
                )}
                {onDelete && (
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onDelete}
                    className="flex items-center space-x-1 text-zinc-500 hover:text-red-500 transition-colors"
                    title="Delete Question"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="hidden sm:inline text-xs">Delete</span>
                  </motion.button>
                )}
              </div>
            )}

            <motion.button 
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleBookmark}
              disabled={bookmarking}
              className={`flex items-center space-x-1 transition-colors ${isBookmarked ? 'text-yellow-500' : 'hover:text-zinc-900 dark:hover:text-zinc-100'}`}
              title={isBookmarked ? "Remove Bookmark" : "Bookmark"}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </motion.button>

            <div className="flex items-center space-x-1" title="Views">
              <Eye className="w-4 h-4" />
              <span>{question.view_count || question.viewCount || 0}</span>
            </div>
            
            <div className="flex items-center space-x-1" title="Answers">
              <MessageSquare className="w-4 h-4" />
              <span>{question.answers_count || question.answersCount || question._count?.answers || 0}</span>
            </div>

            <div className="flex items-center space-x-1" title="Comments">
              <MessageCircle className="w-4 h-4" />
              <span>{question.comments_count || question.commentsCount || question._count?.comments || 0}</span>
            </div>
          </div>
        </div>
      </div>
    </CardWrapper>
  );
}
