import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import RichTextEditor from '../components/editor/RichTextEditor';
import QuestionThread from '../components/questions/QuestionThread';
import AnswerList from '../components/questions/AnswerList';
import { QuestionDetailSkeleton } from '../components/ui/Skeletons';
import api from '../services/api';
import { useQuestionDetail } from '../services/queries';
import { socket, connectSocket } from '../services/socket';

export default function QuestionDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  
  const { data, isLoading: loading, error } = useQuestionDetail(id);
  
  useEffect(() => {
    if (!id) return;
    
    connectSocket();
    socket.emit('join_question', id);
    
    const handleRealtimeUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ['question', id] });
    };

    const handleViewersUpdate = (count) => {
      setLiveViewers(count);
    };

    socket.on('new_answer', handleRealtimeUpdate);
    socket.on('new_comment', handleRealtimeUpdate);
    socket.on('vote_update', handleRealtimeUpdate);
    socket.on('live_viewers_count', handleViewersUpdate);

    return () => {
      socket.emit('leave_question', id);
      socket.off('new_answer', handleRealtimeUpdate);
      socket.off('new_comment', handleRealtimeUpdate);
      socket.off('vote_update', handleRealtimeUpdate);
      socket.off('live_viewers_count', handleViewersUpdate);
    };
  }, [id, queryClient]);
  
  const [liveViewers, setLiveViewers] = useState(1);
  const [newAnswer, setNewAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [optimisticAnswers, setOptimisticAnswers] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const question = data?.question;
  const answers = [...optimisticAnswers, ...(data?.answers || [])];
  
  useEffect(() => {
    if (question) {
      setEditTitle(question.title);
      setEditContent(question.content);
    }
  }, [question]);

  const handleUpdateQuestion = async (e) => {
    e.preventDefault();
    if (!editTitle.trim() || !editContent.trim()) return;
    setSubmitting(true);
    try {
      await api.put(`/questions/${id}`, { title: editTitle, content: editContent });
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ['question', id] });
      toast.success('Question updated successfully');
    } catch (err) {
      console.error('Failed to update question:', err);
      toast.error('Failed to update question');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQuestion = () => {
    setShowDeleteConfirm(true);
  };

  const confirmDeleteQuestion = async () => {
    try {
      await api.delete(`/questions/${id}`);
      toast.success('Question deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      setShowDeleteConfirm(false);
      navigate('/');
    } catch (err) {
      console.error('Failed to delete question:', err);
      toast.error('Failed to delete question');
      setShowDeleteConfirm(false);
    }
  };

  const handlePostAnswer = async (e) => {
    e.preventDefault();
    if (!newAnswer.trim()) return;
    
    setSubmitting(true);
    try {
      await api.post('/answers', {
        question_id: id,
        content: newAnswer
      });
      setNewAnswer('');
      queryClient.invalidateQueries({ queryKey: ['question', id] });
      toast.success('Answer posted successfully');
    } catch (err) {
      console.error('Failed to post answer:', err);
      toast.error('Failed to post answer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAskAI = async () => {
    if (!question) return;
    setAiLoading(true);
    try {
      const response = await api.post('/ai/suggest', {
        questionTitle: question.title,
        questionContent: question.content
      });
      
      setOptimisticAnswers(prev => [{
        id: `ai-${Date.now()}`,
        content: `**AI Generated Suggestion:**\n\n${response.data.answer}`,
        is_accepted: false,
        upvotes: 0,
        downvotes: 0,
        created_at: new Date().toISOString(),
        author: { full_name: 'DevFlow AI', avatar_url: 'https://ui-avatars.com/api/?name=AI&background=0D8ABC&color=fff' }
      }, ...prev]);
      toast.success('AI suggestion generated');
    } catch (err) {
      console.error('AI failed:', err);
      toast.error('Failed to get AI suggestion');
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return <QuestionDetailSkeleton />;
  }

  if (error || !question) {
    return <div className="max-w-4xl mx-auto px-4 py-8 text-center text-zinc-500">Question not found.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 relative">
      <motion.div 
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-full shadow-lg shadow-black/10 text-sm font-medium"
      >
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
        </span>
        {liveViewers} {liveViewers === 1 ? 'person' : 'people'} reading now
      </motion.div>

      {isEditing ? (
        <form onSubmit={handleUpdateQuestion} className="bg-white/70 dark:bg-zinc-950/70 p-6 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 space-y-4">
          <h2 className="text-xl font-bold">Edit Question</h2>
          <input 
            type="text" 
            value={editTitle} 
            onChange={e => setEditTitle(e.target.value)} 
            className="w-full text-lg p-2 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
          />
          <RichTextEditor 
            value={editContent} 
            onChange={setEditContent} 
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIsEditing(false)} className="px-4 py-2 text-zinc-500">Cancel</button>
            <button type="submit" disabled={submitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg">Save Changes</button>
          </div>
        </form>
      ) : (
        <QuestionThread question={question} onEdit={() => setIsEditing(true)} onDelete={handleDeleteQuestion} />
      )}

      <AnswerList answers={answers} onAskAI={handleAskAI} aiLoading={aiLoading} />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="pt-8 border-t border-zinc-200/50 dark:border-zinc-800/50"
      >
        <h3 className="text-xl font-bold text-zinc-900 dark:text-white mb-6">Your Answer</h3>
        <form onSubmit={handlePostAnswer} className="space-y-4">
          <RichTextEditor 
            value={newAnswer}
            onChange={setNewAnswer}
            placeholder="Write your answer here... Markdown is supported!"
          />
          <div className="flex justify-end pt-2">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="submit"
              disabled={submitting}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-colors shadow-lg shadow-blue-500/25 disabled:opacity-50"
            >
              {submitting ? 'Posting...' : 'Post Your Answer'}
            </motion.button>
          </div>
        </form>
      </motion.div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white dark:bg-zinc-900 rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-zinc-200 dark:border-zinc-800"
          >
            <h3 className="text-xl font-bold text-zinc-900 dark:text-white mb-2">Delete Question?</h3>
            <p className="text-zinc-500 dark:text-zinc-400 mb-6">
              Are you sure you want to delete this question? This action cannot be undone and will delete all associated answers and comments.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteQuestion}
                className="px-4 py-2 font-medium text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors"
              >
                Delete
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
