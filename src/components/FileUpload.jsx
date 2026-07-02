import React, { useCallback } from 'react';
import { UploadCloud, File as FileIcon, X } from 'lucide-react';

const FileUpload = ({ file, setFile, accept = "image/*,.pdf", maxSizeMB = 10 }) => {
  const handleDrop = useCallback((e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  }, []);

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileChange(e.target.files[0]);
    }
  };

  const handleFileChange = (selectedFile) => {
    if (selectedFile.size > maxSizeMB * 1024 * 1024) {
      alert(`File size exceeds ${maxSizeMB}MB limit.`);
      return;
    }
    setFile(selectedFile);
  };

  const removeFile = (e) => {
    e.stopPropagation();
    setFile(null);
  };

  return (
    <div className="w-full">
      <div 
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-6 transition-all text-center flex flex-col items-center justify-center cursor-pointer group
          ${file ? 'border-primary-300 bg-primary-50/50' : 'border-slate-300 hover:border-primary-400 hover:bg-slate-50'}`}
      >
        <input 
          type="file" 
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
          accept={accept}
          onChange={handleChange}
        />
        
        {file ? (
          <div className="flex flex-col items-center gap-2 z-10 relative pointer-events-none">
            <div className="p-3 bg-white rounded-full shadow-sm">
              <FileIcon className="text-primary-600" size={28} />
            </div>
            <p className="text-sm font-medium text-slate-700 truncate max-w-[200px]">{file.name}</p>
            <p className="text-xs text-slate-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
            
            <button 
              onClick={removeFile}
              className="mt-2 flex items-center gap-1 text-xs font-medium text-danger-600 hover:text-danger-700 bg-danger-50 hover:bg-danger-100 px-3 py-1.5 rounded-full transition-colors pointer-events-auto"
            >
              <X size={14} /> Remove File
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 z-10 relative pointer-events-none">
            <div className="p-3 bg-white rounded-full shadow-sm group-hover:scale-110 transition-transform">
              <UploadCloud className="text-slate-400 group-hover:text-primary-500 transition-colors" size={28} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700">
                <span className="text-primary-600">Click to upload</span> or drag and drop
              </p>
              <p className="text-xs text-slate-500 mt-1">PDF, JPG, PNG or WEBP (max. {maxSizeMB}MB)</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUpload;
