import { CheckCircle } from 'lucide-react';
import VoteWidget from '../shared/VoteWidget';
import MarkdownPreview from '../editor/MarkdownPreview';
import CommentSection from '../shared/CommentSection';

export default function AnswerCard({ answer }) {
  return (
    <div className={`flex gap-4 p-4 md:p-6 bg-white dark:bg-zinc-950 rounded-xl border ${answer.is_accepted ? 'border-green-500/50 dark:border-green-500/50 shadow-sm shadow-green-500/10' : 'border-zinc-200 dark:border-zinc-800'}`}>
      <div className="flex flex-col items-center flex-shrink-0 pt-2 space-y-4">
        <VoteWidget 
          initialUpvotes={answer.upvotes} 
          initialDownvotes={answer.downvotes}
          entityType="answer"
          entityId={answer.id}
        />
        {answer.is_accepted && (
          <div className="text-green-500" title="Accepted Answer">
            <CheckCircle className="w-8 h-8" />
          </div>
        )}
      </div>
      
      <div className="flex-grow min-w-0">
        <div className="mb-6">
          <MarkdownPreview content={answer.content} />
        </div>

        <div className="flex justify-end mb-2">
          <div className="flex items-center space-x-2 bg-zinc-50 dark:bg-zinc-900 px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800">
            <span className="text-xs text-zinc-500 dark:text-zinc-400 mr-2">
              answered {new Date(answer.created_at).toLocaleDateString()}
            </span>
            <img 
              src={answer.author?.avatar_url || `https://ui-avatars.com/api/?name=${answer.author?.full_name || 'Anonymous'}`} 
              alt="author avatar" 
              className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-700"
            />
            <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
              {answer.author?.full_name || 'Anonymous'}
            </span>
          </div>
        </div>

        <CommentSection comments={answer.comments} entityType="answer" entityId={answer.id} />
      </div>
    </div>
  );
}
