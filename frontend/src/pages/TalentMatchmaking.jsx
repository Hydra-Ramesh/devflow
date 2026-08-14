import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Search, Briefcase, Star, Globe, Link as LinkIcon, CheckCircle2, X } from 'lucide-react';
import api from '../services/api';
import useAuthStore from '../store/useAuthStore';
import toast from 'react-hot-toast';

export default function TalentMatchmaking() {
  const [talents, setTalents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  
  const { user } = useAuthStore();
  const [profileData, setProfileData] = useState({
    isLookingForWork: false,
    preferredRoles: '',
    yearsOfExperience: 0,
    resumeUrl: ''
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    fetchTalents();
  }, [debouncedSearch]);

  const fetchTalents = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/talent?skills=${debouncedSearch}`);
      setTalents(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load talent pool');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...profileData,
        preferredRoles: profileData.preferredRoles.split(',').map(s => s.trim()).filter(Boolean)
      };
      await api.put('/talent/profile', payload);
      toast.success('Talent profile updated!');
      setShowModal(false);
      fetchTalents();
    } catch (err) {
      toast.error('Failed to update profile');
    }
  };

  return (
    <div className="max-w-6xl mx-auto w-full space-y-8 p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-r from-blue-600 to-indigo-700 p-8 rounded-3xl shadow-lg text-white">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Users className="w-8 h-8 opacity-90" />
            Talent Matchmaking
          </h1>
          <p className="mt-2 opacity-90 max-w-2xl text-lg">
            Discover top developers actively looking for their next big opportunity. Hire the best from the DevFlow community based on their verified expertise.
          </p>
        </div>
        {user && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowModal(true)}
            className="px-6 py-3 bg-white text-blue-600 font-bold rounded-xl shadow-md hover:shadow-lg transition-all"
          >
            Update My Status
          </motion.button>
        )}
      </div>

      <div className="relative max-w-2xl">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Filter by skills (e.g. React, Node, Python)..."
          className="w-full pl-12 pr-4 py-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-zinc-900 dark:text-white shadow-sm"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-zinc-200 dark:border-zinc-800 h-64 animate-pulse" />
          ))}
        </div>
      ) : talents.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {talents.map((talent) => (
            <motion.div
              key={talent.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-bl-full -z-10 transition-transform group-hover:scale-110" />
              
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <img
                      src={talent.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${talent.id}`}
                      alt={talent.fullName}
                      className="w-14 h-14 rounded-full border-2 border-white dark:border-zinc-800 shadow-sm"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-green-500 text-white p-0.5 rounded-full ring-2 ring-white dark:ring-zinc-900">
                      <CheckCircle2 className="w-3 h-3" />
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-zinc-900 dark:text-white text-lg">{talent.fullName || 'Anonymous Dev'}</h3>
                    <p className="text-sm text-zinc-500">{talent.designation || 'Software Engineer'}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                  <Briefcase className="w-4 h-4 text-blue-500" />
                  {talent.yearsOfExperience || 0} Years Experience
                </div>
                
                <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  {talent.reputation} Community Rep
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  {talent.preferredRoles?.slice(0, 3).map(role => (
                    <span key={role} className="px-2.5 py-1 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg">
                      {role}
                    </span>
                  ))}
                  {talent.preferredRoles?.length > 3 && (
                    <span className="px-2.5 py-1 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-500 rounded-lg">
                      +{talent.preferredRoles.length - 3}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
                <div className="flex gap-2">
                  {talent.githubUrl && (
                    <a href={talent.githubUrl} target="_blank" rel="noreferrer" className="p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors bg-zinc-50 dark:bg-zinc-800 rounded-full">
                      <Globe className="w-4 h-4" />
                    </a>
                  )}
                  {talent.linkedinUrl && (
                    <a href={talent.linkedinUrl} target="_blank" rel="noreferrer" className="p-2 text-zinc-400 hover:text-blue-500 transition-colors bg-zinc-50 dark:bg-zinc-800 rounded-full">
                      <LinkIcon className="w-4 h-4" />
                    </a>
                  )}
                </div>
                <button className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">
                  View Profile &rarr;
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800">
          <Users className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-zinc-900 dark:text-white mb-2">No Talent Found</h3>
          <p className="text-zinc-500">Try adjusting your filters or search terms.</p>
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white dark:bg-zinc-900 w-full max-w-md rounded-3xl shadow-2xl p-6 z-10 border border-zinc-200 dark:border-zinc-800"
            >
              <button 
                onClick={() => setShowModal(false)}
                className="absolute top-4 right-4 p-2 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-white mb-6">Your Talent Status</h2>
              
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <label className="flex items-center gap-3 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors border border-zinc-200 dark:border-zinc-700">
                  <input 
                    type="checkbox" 
                    checked={profileData.isLookingForWork}
                    onChange={(e) => setProfileData({...profileData, isLookingForWork: e.target.checked})}
                    className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <p className="font-semibold text-zinc-900 dark:text-white">I'm looking for work</p>
                    <p className="text-xs text-zinc-500">Make my profile visible to recruiters</p>
                  </div>
                </label>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Skills / Preferred Roles</label>
                  <input
                    type="text"
                    required
                    placeholder="React, Node.js, Frontend..."
                    value={profileData.preferredRoles}
                    onChange={(e) => setProfileData({...profileData, preferredRoles: e.target.value})}
                    className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-zinc-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Years of Experience</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={profileData.yearsOfExperience}
                    onChange={(e) => setProfileData({...profileData, yearsOfExperience: e.target.value})}
                    className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-zinc-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Resume URL (Optional)</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={profileData.resumeUrl}
                    onChange={(e) => setProfileData({...profileData, resumeUrl: e.target.value})}
                    className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-zinc-900 dark:text-white"
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors mt-4"
                >
                  Save Status
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
