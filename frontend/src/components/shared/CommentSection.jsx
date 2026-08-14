import { useState, useMemo, useEffect } from 'react';
import useAuthStore from '../../store/useAuthStore';
import api from '../../services/api';
import { ThumbsUp, ThumbsDown, MessageSquare, Edit2, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';

function CommentItem({ comment, replies, allComments, entityType, entityId, onUpdate, onDelete, onReply }) {
  const { user } = useAuthStore();
  const [isReplying, setIsReplying] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleVote = async (val) => {
    if (!user) return toast.error('Log in to vote');
    try {
      const res = await api.post(`/comments/${comment.id}/vote`, { value: val });
      onUpdate(res.data.comment);
    } catch (err) {
      toast.error('Failed to vote');
    }
  };

  const handleEdit = async () => {
    if (!editContent.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await api.put(`/comments/${comment.id}`, { content: editContent });
      onUpdate(res.data.comment);
      setIsEditing(false);
      toast.success('Comment updated');
    } catch (err) {
      toast.error('Failed to edit comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;
    try {
      await api.delete(`/comments/${comment.id}`);
      onDelete(comment.id);
      toast.success('Comment deleted');
    } catch (err) {
      toast.error('Failed to delete comment');
    }
  };

  const handleReply = async () => {
    if (!replyContent.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await api.post('/comments', {
        entity_type: entityType,
        entity_id: entityId,
        content: replyContent,
        parentId: comment.id
      });
      onReply(res.data.comment);
      setIsReplying(false);
      setReplyContent('');
      toast.success('Reply added');
    } catch (err) {
      toast.error('Failed to reply');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-3 mt-2 last:mb-0">
      <div className="flex items-start gap-3 text-sm text-zinc-800 dark:text-zinc-200">
        <img 
          src={comment.author?.avatar_url || `https://ui-avatars.com/api/?name=${comment.author?.full_name || 'Anonymous'}`} 
          alt="Avatar" 
          className="w-8 h-8 rounded-full flex-shrink-0 mt-1 object-cover border border-zinc-200 dark:border-zinc-700" 
        />
        <div className="flex-grow min-w-0">
          <div className="bg-zinc-100 dark:bg-zinc-800/60 rounded-2xl px-4 py-3 shadow-sm inline-block min-w-0 max-w-full">
            <div className="font-semibold text-xs mb-1 text-zinc-900 dark:text-zinc-100">
              {comment.author?.full_name || 'Anonymous'}
            </div>
            {isEditing ? (
              <div className="flex flex-col gap-2">
                <input 
                  type="text" 
                  value={editContent} 
                  onChange={(e) => setEditContent(e.target.value)} 
                  className="w-full text-sm p-2 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  autoFocus
                />
                <div className="flex items-center gap-2">
                  <button disabled={isSubmitting} onClick={handleEdit} className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-md font-medium">Save</button>
                  <button onClick={() => setIsEditing(false)} className="text-xs text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300">Cancel</button>
                </div>
              </div>
            ) : (
              <div className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                {comment.content}
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-3 mt-1.5 px-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span className="opacity-70 font-normal">{new Date(comment.created_at || comment.createdAt).toLocaleString()}</span>
            
            <button onClick={() => handleVote(1)} className="hover:text-blue-500 transition-colors flex items-center gap-1">
              <ThumbsUp className="w-3.5 h-3.5" /> {comment.upvotes > 0 && comment.upvotes}
            </button>
            <button onClick={() => handleVote(-1)} className="hover:text-red-500 transition-colors flex items-center gap-1">
              <ThumbsDown className="w-3.5 h-3.5" /> {comment.downvotes > 0 && comment.downvotes}
            </button>
            
            <button onClick={() => setIsReplying(!isReplying)} className="hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors">
              Reply
            </button>
            
            {user?.id === comment.authorId && (
              <>
                <button onClick={() => setIsEditing(!isEditing)} className="hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors">
                  Edit
                </button>
                <button onClick={handleDelete} className="hover:text-red-500 transition-colors">
                  Delete
                </button>
              </>
            )}
          </div>

          {isReplying && (
            <div className="mt-3 flex items-start gap-2">
              <input
                type="text"
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder="Write a reply..."
                className="flex-grow text-sm p-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                autoFocus
              />
              <button
                disabled={isSubmitting || !replyContent.trim()}
                onClick={handleReply}
                className="px-3 py-2 text-xs bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                Reply
              </button>
              <button
                onClick={() => setIsReplying(false)}
                className="px-3 py-2 text-xs text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {replies.length > 0 && (
        <div className="pl-6 ml-4 mt-1 border-l-2 border-zinc-200 dark:border-zinc-700/50">
          {replies.map(reply => (
            <CommentItem
              key={reply.id}
              comment={reply}
              replies={allComments.filter(c => c.parentId === reply.id)}
              allComments={allComments}
              entityType={entityType}
              entityId={entityId}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onReply={onReply}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CommentSection({ comments = [], entityType, entityId }) {
  const { user } = useAuthStore();
  const [localComments, setLocalComments] = useState(comments || []);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showInput, setShowInput] = useState(false);
  const [visibleCount, setVisibleCount] = useState(2);

  useEffect(() => {
    if (comments) {
      setLocalComments(comments);
    }
  }, [comments]);

  const topLevelComments = useMemo(() => {
    return localComments.filter(c => !c.parentId);
  }, [localComments]);

  const handleUpdate = (updatedComment) => {
    setLocalComments(prev => prev.map(c => c.id === updatedComment.id ? { ...c, ...updatedComment } : c));
  };

  const handleDelete = (id) => {
    setLocalComments(prev => prev.filter(c => c.id !== id && c.parentId !== id));
  };

  const handleAdd = (comment) => {
    setLocalComments(prev => [...prev, comment]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;

    setIsSubmitting(true);
    try {
      const response = await api.post('/comments', {
        entity_type: entityType,
        entity_id: entityId,
        content: newComment
      });

      handleAdd(response.data.comment);
      setNewComment('');
      setShowInput(false);
      toast.success('Comment posted');
    } catch (err) {
      toast.error('Failed to post comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mt-4 border-t border-zinc-100 dark:border-zinc-800 pt-4 px-2">
      {topLevelComments.length > 0 && (
        <div className="space-y-1 mb-4">
          {topLevelComments.slice(0, visibleCount).map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              replies={localComments.filter(c => c.parentId === comment.id)}
              allComments={localComments}
              entityType={entityType}
              entityId={entityId}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
              onReply={handleAdd}
            />
          ))}
          {topLevelComments.length > visibleCount && (
            <button
              onClick={() => setVisibleCount(prev => prev + 5)}
              className="mt-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors font-medium hover:underline"
            >
              Show more comments ({topLevelComments.length - visibleCount} hidden)
            </button>
          )}
        </div>
      )}

      {user ? (
        showInput ? (
          <form onSubmit={handleSubmit} className="mt-2 flex items-start gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Use comments to ask for more information or suggest improvements..."
              className="flex-grow text-sm p-2 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
              autoFocus
            />
            <button
              type="submit"
              disabled={isSubmitting || !newComment.trim()}
              className="px-3 py-2 text-sm bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              Add Comment
            </button>
            <button
              type="button"
              onClick={() => setShowInput(false)}
              className="px-3 py-2 text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            onClick={() => setShowInput(true)}
            className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors font-medium"
          >
            Add a comment
          </button>
        )
      ) : (
        <p className="text-sm text-zinc-500 dark:text-zinc-400 italic">Log in to add a comment.</p>
      )}
    </div>
  );
}
