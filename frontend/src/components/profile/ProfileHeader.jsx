import { Globe, Briefcase, Building2, Edit, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

const GithubIcon = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const LinkedinIcon = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

export default function ProfileHeader({ profile, isCurrentUser, currentUser }) {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col md:flex-row items-start md:items-center gap-6 bg-white dark:bg-[#1E293B] p-8 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
      <img
        src={profile.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.fullName || 'User')}&background=0D8ABC&color=fff`}
        alt={profile.fullName}
        className="w-24 h-24 rounded-full shadow-md object-cover border-4 border-white dark:border-gray-700"
      />
      <div className="flex-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              {profile.fullName || 'Developer'}
            </h1>
            
            {(profile.designation || profile.company) && (
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                {profile.designation && (
                  <span className="flex items-center gap-1.5"><Briefcase className="w-4 h-4" /> {profile.designation}</span>
                )}
                {profile.company && (
                  <span className="flex items-center gap-1.5"><Building2 className="w-4 h-4" /> {profile.company}</span>
                )}
              </div>
            )}
          </div>
          
          {isCurrentUser ? (
            <button 
              onClick={() => navigate('/profile/edit')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white rounded-lg text-sm font-medium transition-colors"
            >
              <Edit className="w-4 h-4" /> Edit Profile
            </button>
          ) : currentUser ? (
            <button 
              onClick={async () => {
                try {
                  const res = await api.post('/conversations', { receiverId: profile.id });
                  const conv = res.data.conversation;
                  navigate(`/chat?conversationId=${conv.id}`);
                } catch (err) {
                  toast.error('Failed to start conversation');
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
            >
              <MessageSquare className="w-4 h-4" /> Message
            </button>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
          <div className="flex items-center gap-1.5 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-500 px-3 py-1 rounded-full font-medium border border-yellow-200/50 dark:border-yellow-700/30">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
            {profile.reputation} Reputation
          </div>
          <span>•</span>
          <span>{profile.stats.questions} Questions</span>
          <span>•</span>
          <span>{profile.stats.answers} Answers</span>
        </div>

        {(profile.githubUrl || profile.linkedinUrl || profile.portfolioUrl) && (
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center gap-4">
            {profile.githubUrl && (
              <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-zinc-900 dark:hover:text-white transition-colors" title="GitHub">
                <GithubIcon className="w-5 h-5" />
              </a>
            )}
            {profile.linkedinUrl && (
              <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors" title="LinkedIn">
                <LinkedinIcon className="w-5 h-5" />
              </a>
            )}
            {profile.portfolioUrl && (
              <a href={profile.portfolioUrl} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors" title="Portfolio">
                <Globe className="w-5 h-5" />
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
