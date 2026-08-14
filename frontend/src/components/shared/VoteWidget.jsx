import { useState } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function VoteWidget({ initialUpvotes = 0, initialDownvotes = 0, entityType, entityId }) {
  const [votes, setVotes] = useState(initialUpvotes - initialDownvotes);
  const [userVote, setUserVote] = useState(0); // 1 for upvote, -1 for downvote, 0 for none
  const { user } = useAuthStore();

  const handleVote = async (type) => {
    if (!user) {
      toast.error('Please login to vote');
      return;
    }

    const newVote = userVote === type ? 0 : type;
    
    // Optimistic update
    const voteDiff = newVote - userVote;
    setVotes(prev => prev + voteDiff);
    setUserVote(newVote);

    try {
      await api.post('/votes', {
        entity_type: entityType,
        entity_id: entityId,
        vote_type: newVote
      });
    } catch (err) {
      // Revert on failure
      setVotes(prev => prev - voteDiff);
      setUserVote(userVote);
      console.error('Vote failed', err);
      toast.error('Vote failed');
    }
  };

  return (
    <div className="flex flex-col items-center space-y-1 p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
      <button 
        onClick={() => handleVote(1)}
        className={`p-1 rounded-full transition-colors ${userVote === 1 ? 'text-orange-500 bg-orange-100 dark:bg-orange-950/50' : 'text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800'}`}
      >
        <ChevronUp className="w-6 h-6" />
      </button>
      <span className="text-lg font-semibold text-zinc-700 dark:text-zinc-300">
        {votes}
      </span>
      <button 
        onClick={() => handleVote(-1)}
        className={`p-1 rounded-full transition-colors ${userVote === -1 ? 'text-blue-500 bg-blue-100 dark:bg-blue-950/50' : 'text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800'}`}
      >
        <ChevronDown className="w-6 h-6" />
      </button>
    </div>
  );
}
