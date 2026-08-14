export default function ProfileTabs({ activeTab, setActiveTab, isCurrentUser }) {
  const tabs = [
    { id: 'all_questions', label: isCurrentUser ? 'My Questions' : 'Questions' },
    { id: 'questions', label: 'Recent Questions' },
  ];

  if (isCurrentUser) {
    tabs.push({ id: 'bookmarks', label: 'Bookmarks' });
    tabs.push({ id: 'settings', label: 'Settings' });
  }

  return (
    <div className="flex space-x-4 border-b border-gray-200 dark:border-gray-800">
      {tabs.map(tab => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`pb-4 px-2 font-medium text-sm transition-colors relative ${
            activeTab === tab.id
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
          }`}
        >
          {tab.label}
          {activeTab === tab.id && (
            <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 dark:bg-blue-400 rounded-t-full"></span>
          )}
        </button>
      ))}
    </div>
  );
}
