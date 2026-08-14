import React, { useState, useEffect } from 'react';
import { Shield, FileText, Check, X, BarChart3, Users, MessageSquare, Trash2, Edit, Bug } from 'lucide-react';
import api from '../lib/api';
import useAuthStore from '../store/useAuthStore';
import { Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function Admin() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard, articles, bugs, users
  const [stats, setStats] = useState(null);
  const [pendingArticles, setPendingArticles] = useState([]);
  const [allArticles, setAllArticles] = useState([]);
  const [bugReports, setBugReports] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  if (!user || user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [statsRes, pendingRes, allArticlesRes, bugsRes, usersRes] = await Promise.all([
        api.get('/articles/admin/stats'),
        api.get('/articles/admin/pending'),
        api.get('/articles/admin/all'),
        api.get('/bugs'),
        api.get('/users')
      ]);
      setStats(statsRes.data.stats);
      setPendingArticles(pendingRes.data.articles);
      setAllArticles(allArticlesRes.data.articles);
      setBugReports(bugsRes.data);
      setAllUsers(usersRes.data);
    } catch (error) {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateArticleStatus = async (articleId, status) => {
    try {
      await api.put(`/articles/admin/${articleId}/status`, { status });
      toast.success(`Article ${status.toLowerCase()} successfully`);
      fetchData(); // refresh to update stats and lists
    } catch (error) {
      toast.error('Failed to update article status');
    }
  };

  const handleDeleteArticle = async (articleId) => {
    if (!window.confirm('Are you sure you want to delete this article?')) return;
    try {
      await api.delete(`/articles/admin/${articleId}`);
      toast.success('Article deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete article');
    }
  };

  const handleResolveBug = async (bugId, currentReply) => {
    const reply = window.prompt('Enter your reply message to the user:', currentReply || '');
    if (reply === null) return;
    
    try {
      await api.put(`/bugs/${bugId}`, { adminReply: reply });
      toast.success('Bug resolved and message sent to user');
      fetchData();
    } catch (error) {
      toast.error('Failed to resolve bug');
    }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div></div>;
  }

  return (
    <div className="max-w-6xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-fuchsia-100 dark:bg-fuchsia-500/20 text-fuchsia-600 dark:text-fuchsia-400 rounded-xl">
            <Shield className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white">Admin Dashboard</h1>
            <p className="text-zinc-500 mt-1">Platform overview and moderation queue</p>
          </div>
        </div>
        <div className="flex gap-2 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl">
          {['dashboard', 'articles', 'bugs', 'users'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${activeTab === tab ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl">
              <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400 mb-2">
                <Users className="w-5 h-5" />
                <span className="font-medium">Total Users</span>
              </div>
              <p className="text-3xl font-bold text-zinc-900 dark:text-white">{stats?.usersCount || 0}</p>
            </div>
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl">
              <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400 mb-2">
                <FileText className="w-5 h-5" />
                <span className="font-medium">Published Articles</span>
              </div>
              <p className="text-3xl font-bold text-zinc-900 dark:text-white">{stats?.articlesCount || 0}</p>
            </div>
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl">
              <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400 mb-2">
                <MessageSquare className="w-5 h-5" />
                <span className="font-medium">Total Questions</span>
              </div>
              <p className="text-3xl font-bold text-zinc-900 dark:text-white">{stats?.questionsCount || 0}</p>
            </div>
            <div className="bg-fuchsia-50 dark:bg-fuchsia-500/10 border border-fuchsia-200 dark:border-fuchsia-500/20 p-6 rounded-2xl">
              <div className="flex items-center gap-3 text-fuchsia-600 dark:text-fuchsia-400 mb-2">
                <BarChart3 className="w-5 h-5" />
                <span className="font-medium">Pending Review</span>
              </div>
              <p className="text-3xl font-bold text-fuchsia-700 dark:text-fuchsia-300">{stats?.pendingArticles || 0}</p>
            </div>
          </div>

          {/* Moderation Queue */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-zinc-200 dark:border-zinc-800">
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Article Moderation Queue</h2>
            </div>
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {pendingArticles.length === 0 ? (
                <div className="p-8 text-center text-zinc-500">
                  <Check className="w-12 h-12 mx-auto mb-3 text-green-500/50" />
                  <p>All caught up! No pending articles to review.</p>
                </div>
              ) : (
                pendingArticles.map((article) => (
                  <div key={article.id} className="p-6 flex flex-col sm:flex-row gap-6 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-2">{article.title}</h3>
                      <div className="text-sm text-zinc-500 mb-4 line-clamp-3">
                        {article.content}
                      </div>
                      <div className="flex items-center gap-4 text-xs font-medium text-zinc-500">
                        <span>By: {article.author?.fullName || 'Unknown'}</span>
                        <span>Submitted: {new Date(article.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex sm:flex-col gap-3 justify-center sm:justify-start">
                      <button
                        onClick={() => handleUpdateArticleStatus(article.id, 'PUBLISHED')}
                        className="flex items-center justify-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-500/20 rounded-lg font-medium transition-colors"
                      >
                        <Check className="w-4 h-4" />
                        Approve
                      </button>
                      <button
                        onClick={() => handleUpdateArticleStatus(article.id, 'REJECTED')}
                        className="flex items-center justify-center gap-2 px-4 py-2 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 rounded-lg font-medium transition-colors"
                      >
                        <X className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'articles' && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">All Articles (Including AI)</h2>
            {/* Can add a manual Add button here in the future if desired */}
          </div>
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {allArticles.length === 0 ? (
              <div className="p-8 text-center text-zinc-500">No articles found.</div>
            ) : (
              allArticles.map((article) => (
                <div key={article.id} className="p-6 flex flex-col sm:flex-row gap-6 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">{article.title}</h3>
                      {article.isAiGenerated && (
                        <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs font-medium rounded-full">AI: {article.companySource}</span>
                      )}
                      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${article.status === 'PUBLISHED' ? 'bg-green-100 text-green-700' : article.status === 'REJECTED' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {article.status}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-zinc-500">
                      Author: {article.author?.fullName || 'Unknown'} | Views: {article.viewCount || 0}
                    </div>
                  </div>
                  <div className="flex gap-3 items-center">
                    <button onClick={() => handleDeleteArticle(article.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'bugs' && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Bug Reports</h2>
          </div>
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {bugReports.length === 0 ? (
              <div className="p-8 text-center text-zinc-500">No bugs reported.</div>
            ) : (
              bugReports.map((bug) => (
                <div key={bug._id} className="p-6 flex flex-col gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className={`px-2 py-1 text-xs font-medium rounded-md ${bug.status === 'OPEN' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'}`}>
                        {bug.status}
                      </span>
                      <p className="mt-3 text-zinc-900 dark:text-white font-medium">{bug.description}</p>
                    </div>
                    <div className="text-xs text-zinc-500">
                      Reported by {bug.reporter?.fullName} <br/> {new Date(bug.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  
                  {bug.adminReply && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-100 dark:border-blue-800">
                      <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">Admin Reply:</p>
                      <p className="text-sm text-blue-800 dark:text-blue-200 mt-1">{bug.adminReply}</p>
                    </div>
                  )}

                  {bug.status === 'OPEN' && (
                    <div className="flex justify-end">
                      <button
                        onClick={() => handleResolveBug(bug._id, bug.adminReply)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
                      >
                        Resolve & Reply
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">User Activity</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-200 dark:border-zinc-800">
                  <th className="p-4 text-sm font-semibold text-zinc-600 dark:text-zinc-400">User</th>
                  <th className="p-4 text-sm font-semibold text-zinc-600 dark:text-zinc-400">Email</th>
                  <th className="p-4 text-sm font-semibold text-zinc-600 dark:text-zinc-400">Role</th>
                  <th className="p-4 text-sm font-semibold text-zinc-600 dark:text-zinc-400">Reputation</th>
                  <th className="p-4 text-sm font-semibold text-zinc-600 dark:text-zinc-400">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {allUsers.map(u => (
                  <tr key={u.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30">
                    <td className="p-4 flex items-center gap-3">
                      <img src={u.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${u.fullName}`} alt="" className="w-8 h-8 rounded-full" />
                      <span className="font-medium text-zinc-900 dark:text-white">{u.fullName}</span>
                    </td>
                    <td className="p-4 text-sm text-zinc-600 dark:text-zinc-400">{u.email}</td>
                    <td className="p-4 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${u.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4 text-sm font-medium text-zinc-900 dark:text-white">{u.reputation}</td>
                    <td className="p-4 text-sm text-zinc-600 dark:text-zinc-400">{new Date(u.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
