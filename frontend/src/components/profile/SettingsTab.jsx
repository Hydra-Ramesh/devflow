import { useState, useEffect } from 'react';
import { Mail, Smartphone, Laptop, Trash2, Key, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import useAuthStore from '../../store/useAuthStore';
import toast from 'react-hot-toast';

export default function SettingsTab({ profile }) {
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [resetLoading, setResetLoading] = useState(false);
  const { user } = useAuthStore();

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const res = await api.get('/auth/sessions');
      setSessions(res.data.sessions);
    } catch (error) {
      toast.error('Failed to load sessions');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRevokeSession = async (sessionId) => {
    if (!window.confirm('Are you sure you want to log out of this device?')) return;
    
    try {
      await api.delete(`/auth/sessions/${sessionId}`);
      toast.success('Device logged out successfully');
      fetchSessions();
    } catch (error) {
      toast.error('Failed to logout device');
    }
  };

  const handleResetPassword = async () => {
    setResetLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: profile.email });
      toast.success('Password reset link sent to your email!');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to send reset link');
    } finally {
      setResetLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-32 bg-gray-200 dark:bg-gray-800 rounded-xl"></div>
        <div className="h-32 bg-gray-200 dark:bg-gray-800 rounded-xl"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Device Sessions Section */}
      <section className="bg-white dark:bg-[#1E293B] rounded-xl border border-gray-100 dark:border-gray-800 overflow-hidden shadow-sm">
        <div className="p-6 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-blue-500" />
            Active Devices
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manage devices currently logged into your account.
          </p>
        </div>
        
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {sessions.map((session, index) => {
            const isDesktop = session.device === 'Desktop' || !session.device;
            // The current session is usually the most recent one if we just logged in,
            // but since we can't perfectly identify "this" session without decoding JWT in frontend,
            // we highlight the first one (most recently active).
            const isCurrent = index === 0;

            return (
              <div key={session.id} className="p-6 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                <div className="flex gap-4">
                  <div className="p-3 bg-blue-50 dark:bg-blue-500/10 rounded-lg h-fit">
                    {isDesktop ? (
                      <Laptop className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                    ) : (
                      <Smartphone className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                      {session.os} - {session.browser}
                      {isCurrent && (
                        <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400 rounded-full font-medium">
                          Current Session
                        </span>
                      )}
                    </h4>
                    <div className="text-sm text-gray-500 dark:text-gray-400 mt-1 space-y-0.5">
                      <p>IP Address: {session.ip}</p>
                      <p>Last Active: {new Date(session.lastActive).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
                
                <button
                  onClick={() => handleRevokeSession(session.id)}
                  className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 px-4 py-2 rounded-lg font-medium transition-colors text-sm flex items-center gap-2 w-full sm:w-auto justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                  {isCurrent ? 'Log Out Current Device' : 'Log Out Device'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Security Section */}
      <section className="bg-white dark:bg-[#1E293B] rounded-xl border border-gray-100 dark:border-gray-800 overflow-hidden shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-1">
          <Key className="w-5 h-5 text-fuchsia-500" />
          Security
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Update your password to keep your account secure.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-100 dark:border-gray-700">
          <div>
            <h4 className="font-medium text-gray-900 dark:text-white">Reset Password</h4>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              We'll send a secure link to {profile.email}
            </p>
          </div>
          <button
            onClick={handleResetPassword}
            disabled={resetLoading}
            className="bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 px-5 py-2.5 rounded-lg font-medium transition-colors text-sm disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
          >
            {resetLoading ? 'Sending...' : 'Send Reset Link'}
            <Mail className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
