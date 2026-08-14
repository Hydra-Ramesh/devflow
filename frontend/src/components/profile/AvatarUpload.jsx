import { Camera } from 'lucide-react';
import { useRef } from 'react';

export default function AvatarUpload({ avatarPreview, setAvatarFile, setAvatarPreview }) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col items-center sm:flex-row sm:items-start gap-8">
      <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
        <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-zinc-100 dark:border-zinc-800 shadow-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
          {avatarPreview ? (
            <img src={avatarPreview} alt="Avatar Preview" className="w-full h-full object-cover" />
          ) : (
            <Camera className="w-10 h-10 text-zinc-400" />
          )}
        </div>
        <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Camera className="w-8 h-8 text-white" />
        </div>
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept="image/*" 
          className="hidden" 
        />
      </div>
      <div className="flex-1 text-center sm:text-left space-y-2 pt-4">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Profile Photo</h3>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Upload a professional photo. We recommend 256x256px or larger.
          (Powered by Cloudinary)
        </p>
      </div>
    </div>
  );
}
