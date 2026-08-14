import QuestionCard from '../questions/QuestionCard';
import SettingsTab from './SettingsTab';

export default function ProfileTabContent({ activeTab, allQuestions, recentQuestions, bookmarks, profile }) {
  const getTabContent = () => {
    switch (activeTab) {
      case 'all_questions':
        return { data: allQuestions, emptyMessage: 'No questions asked yet.' };
      case 'questions':
        return { data: recentQuestions, emptyMessage: 'No recent questions asked.' };
      case 'bookmarks':
        return { data: bookmarks, emptyMessage: 'No bookmarks saved yet.' };
      default:
        return { data: [], emptyMessage: 'No content.' };
    }
  };

  if (activeTab === 'settings') {
    return <SettingsTab profile={profile} />;
  }

  const { data, emptyMessage } = getTabContent();

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-12 bg-white dark:bg-[#1E293B] rounded-xl border border-gray-100 dark:border-gray-800">
        <p className="text-gray-500 dark:text-gray-400">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {data.map((question) => {
        // If it's a bookmark, it already has an author, otherwise we inject the profile as author
        const questionData = activeTab === 'bookmarks' ? question : { ...question, author: profile };
        return <QuestionCard key={question.id} question={questionData} />;
      })}
    </div>
  );
}
