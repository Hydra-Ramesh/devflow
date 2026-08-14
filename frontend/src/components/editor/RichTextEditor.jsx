import { useState, useRef } from 'react';
import MDEditor from '@uiw/react-md-editor';
import { Sparkles, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

export default function RichTextEditor({ value, onChange, placeholder }) {
  const [isModifying, setIsModifying] = useState(false);
  const [showAiPrompt, setShowAiPrompt] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const fileInputRef = useRef(null);

  const handleAiModify = async () => {
    if (!aiPrompt?.trim()) return toast.error('Please enter instructions for the AI');
    
    setIsModifying(true);
    try {
      const response = await api.post('/ai/modify-content', { 
        content: value || '',
        prompt: aiPrompt
      });
      onChange(response.data.modifiedContent);
      setAiPrompt('');
      setShowAiPrompt(false);
      toast.success('Content updated by AI!');
    } catch (error) {
      toast.error('Failed to modify content');
    } finally {
      setIsModifying(false);
    }
  };

  const handleImageUpload = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    try {
      const res = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return res.data.url;
    } catch (err) {
      toast.error('Failed to upload image');
      return '';
    }
  };

  const handleInsertImageUrl = () => {
    const url = window.prompt("Enter image URL:");
    if (url) {
      onChange((value || '') + `\n![image](${url})\n`);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = await handleImageUpload(file);
    if (url) {
      onChange((value || '') + `\n![image](${url})\n`);
    }
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end gap-2">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 rounded-lg font-medium transition-colors shadow-sm"
          title="Upload Image"
        >
          <ImageIcon className="w-4 h-4" />
          Upload Image
        </button>
        <button
          type="button"
          onClick={handleInsertImageUrl}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 rounded-lg font-medium transition-colors shadow-sm"
          title="Insert Image URL"
        >
          Insert Image URL
        </button>
        <button
          type="button"
          onClick={() => setShowAiPrompt(!showAiPrompt)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-indigo-100 text-indigo-700 hover:bg-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400 dark:hover:bg-indigo-900/50 rounded-lg font-medium transition-colors shadow-sm"
          title="AI Copilot"
        >
          <Sparkles className="w-4 h-4" />
          AI Review
        </button>
      </div>

      {showAiPrompt && (
        <div className="flex gap-2 p-3 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="What do you want to change? (e.g. Make this more professional, fix grammar...)"
            className="flex-1 bg-white dark:bg-zinc-900 border border-indigo-200 dark:border-indigo-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAiModify();
              }
            }}
          />
          <button
            type="button"
            onClick={handleAiModify}
            disabled={isModifying || !aiPrompt.trim()}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isModifying ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Apply
          </button>
        </div>
      )}

      <div data-color-mode="light" className="dark:hidden border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
        <MDEditor
          value={value}
          onChange={onChange}
          height={400}
          preview="edit"
          onDrop={async (event) => {
            event.preventDefault();
            if (event.dataTransfer.files && event.dataTransfer.files[0]) {
              const url = await handleImageUpload(event.dataTransfer.files[0]);
              if (url) {
                const imageMarkdown = `\n![image](${url})\n`;
                onChange((value || '') + imageMarkdown);
              }
            }
          }}
        />
      </div>
      <div data-color-mode="dark" className="hidden dark:block border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
        <MDEditor
          value={value}
          onChange={onChange}
          height={400}
          preview="edit"
          onDrop={async (event) => {
            event.preventDefault();
            if (event.dataTransfer.files && event.dataTransfer.files[0]) {
              const url = await handleImageUpload(event.dataTransfer.files[0]);
              if (url) {
                const imageMarkdown = `\n![image](${url})\n`;
                onChange((value || '') + imageMarkdown);
              }
            }
          }}
        />
      </div>
    </div>
  );
}
