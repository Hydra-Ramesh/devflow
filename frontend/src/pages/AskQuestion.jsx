import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import toast from 'react-hot-toast';
import { FullPageLoader } from '../components/ui/Skeletons';
import QuestionForm from '../components/questions/QuestionForm';

export default function AskQuestion() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const response = await api.post('/questions', {
        title,
        content,
        tags: tags.split(',').map(t => t.trim()).filter(Boolean)
      });
      
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      toast.success('Question published successfully!');
      navigate(`/question/${response.data.question.id}`);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Failed to post question');
      setError(err.response?.data?.error || 'Failed to post question');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {loading && <FullPageLoader message="Publishing your question..." />}
      <div className="max-w-5xl mx-auto px-4 py-8">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-extrabold text-zinc-900 dark:text-white tracking-tight">Ask a public question</h1>
          <p className="text-zinc-500 dark:text-zinc-400 mt-4 p-5 bg-blue-50/80 dark:bg-blue-900/20 backdrop-blur-md rounded-xl border border-blue-100/50 dark:border-blue-800/50 text-lg">
            The DevFlow community is here to help you. Be specific and imagine you're asking a question to another person.
          </p>
        </motion.div>

        <QuestionForm 
          title={title}
          setTitle={setTitle}
          content={content}
          setContent={setContent}
          tags={tags}
          setTags={setTags}
          handleSubmit={handleSubmit}
          loading={loading}
          error={error}
        />
      </div>
    </>
  );
}
