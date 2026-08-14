import { motion } from 'framer-motion';
import QuestionCard from './QuestionCard';
import CommentSection from '../shared/CommentSection';

export default function QuestionThread({ question, onEdit, onDelete }) {
  if (!question) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-0"
    >
      <QuestionCard question={question} isDetail={true} onEdit={onEdit} onDelete={onDelete} />
      <div className="px-4 md:px-6 mt-4">
        <CommentSection comments={question.comments} entityType="question" entityId={question.id} />
      </div>
    </motion.div>
  );
}
