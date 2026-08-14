import { User, Clock, Hash, ThumbsUp, ThumbsDown, Eye } from 'lucide-react';
import MarkdownPreview from '../editor/MarkdownPreview';

export default function ArticleCard({ article, onClick }) {
  if (!article) return null;
  
  const author = article.author || { fullName: 'Unknown', avatarUrl: '', designation: '' };
  
  return (
    <article 
      className="group relative bg-white/70 dark:bg-zinc-950/70 backdrop-blur-md border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:shadow-blue-500/5 transition-all overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/10 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      
      <div className="relative z-10 flex items-center gap-3 mb-4">
        {author.avatarUrl ? (
          <img src={author.avatarUrl} alt="" className="w-10 h-10 rounded-full object-cover" />
        ) : (
          <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
            <User className="w-5 h-5 text-zinc-400" />
          </div>
        )}
        <div>
          <h3 className="font-medium text-zinc-900 dark:text-white">{author.fullName}</h3>
          <p className="text-xs text-zinc-500">{author.designation || 'Member'}</p>
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs text-zinc-500">
          <Clock className="w-4 h-4" />
          {new Date(article.createdAt || article.created_at || Date.now()).toLocaleDateString()}
        </div>
      </div>
      
      <h2 
        onClick={onClick}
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
          <span className="flex items-center gap-1">
            <ThumbsUp className="w-4 h-4" /> {article.upvotes || 0}
          </span>
          <span className="flex items-center gap-1">
            <ThumbsDown className="w-4 h-4" /> {article.downvotes || 0}
          </span>
          <span className="flex items-center gap-1.5 ml-2">
            <Eye className="w-4 h-4" />
            {article.viewCount || 0} Views
          </span>
        </div>
      </div>
    </article>
  );
}
