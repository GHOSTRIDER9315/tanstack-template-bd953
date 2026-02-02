import { useState, useRef } from 'react';
import { Link, Image, FileText, X, Plus } from 'lucide-react';

export type StudyMode = 'flashcards' | 'summary' | 'quiz' | 'notes' | 'mindmap' | 'explain';

export interface StudentData {
  text: string;
  links: string[];
  images: File[];
  imageDescriptions: string[];
}

interface StudentDataInputProps {
  data: StudentData;
  onChange: (data: StudentData) => void;
}

export const StudentDataInput = ({ data, onChange }: StudentDataInputProps) => {
  const [newLink, setNewLink] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addLink = () => {
    if (newLink.trim() && !data.links.includes(newLink.trim())) {
      onChange({
        ...data,
        links: [...data.links, newLink.trim()],
      });
      setNewLink('');
    }
  };

  const removeLink = (index: number) => {
    onChange({
      ...data,
      links: data.links.filter((_, i) => i !== index),
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newImages = Array.from(files);
      onChange({
        ...data,
        images: [...data.images, ...newImages],
      });
    }
  };

  const removeImage = (index: number) => {
    onChange({
      ...data,
      images: data.images.filter((_, i) => i !== index),
      imageDescriptions: data.imageDescriptions.filter((_, i) => i !== index),
    });
  };

  const updateImageDescription = (index: number, description: string) => {
    const newDescriptions = [...data.imageDescriptions];
    newDescriptions[index] = description;
    onChange({
      ...data,
      imageDescriptions: newDescriptions,
    });
  };

  return (
    <div className="space-y-6">
      {/* Text Input */}
      <div>
        <label className="flex items-center gap-2 mb-2 text-sm font-medium text-gray-300">
          <FileText className="w-4 h-4 text-purple-400" />
          Paste Your Content
        </label>
        <textarea
          value={data.text}
          onChange={(e) => onChange({ ...data, text: e.target.value })}
          placeholder="Paste your notes, lecture content, textbook excerpts, or any text you want to study..."
          className="w-full h-40 p-4 text-sm text-white placeholder-gray-500 border rounded-lg resize-none bg-gray-800/50 border-purple-500/20 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent"
        />
      </div>

      {/* Links Input */}
      <div>
        <label className="flex items-center gap-2 mb-2 text-sm font-medium text-gray-300">
          <Link className="w-4 h-4 text-blue-400" />
          Add Links
        </label>
        <div className="flex gap-2 mb-2">
          <input
            type="url"
            value={newLink}
            onChange={(e) => setNewLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addLink();
              }
            }}
            placeholder="https://example.com/article..."
            className="flex-1 px-4 py-2 text-sm text-white placeholder-gray-500 border rounded-lg bg-gray-800/50 border-blue-500/20 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent"
          />
          <button
            onClick={addLink}
            disabled={!newLink.trim()}
            className="px-4 py-2 text-white transition-colors bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        {data.links.length > 0 && (
          <div className="space-y-2">
            {data.links.map((link, index) => (
              <div
                key={index}
                className="flex items-center gap-2 px-3 py-2 text-sm border rounded-lg bg-gray-800/30 border-blue-500/10"
              >
                <Link className="flex-shrink-0 w-3 h-3 text-blue-400" />
                <span className="flex-1 text-gray-300 truncate">{link}</span>
                <button
                  onClick={() => removeLink(index)}
                  className="text-gray-500 transition-colors hover:text-red-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Image Upload */}
      <div>
        <label className="flex items-center gap-2 mb-2 text-sm font-medium text-gray-300">
          <Image className="w-4 h-4 text-green-400" />
          Upload Images
        </label>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleImageUpload}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full px-4 py-8 text-sm text-gray-400 transition-colors border-2 border-dashed rounded-lg border-green-500/20 bg-gray-800/30 hover:border-green-500/50 hover:text-gray-300"
        >
          <div className="flex flex-col items-center gap-2">
            <Image className="w-8 h-8 text-green-400/50" />
            <span>Click to upload images or screenshots</span>
            <span className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</span>
          </div>
        </button>

        {data.images.length > 0 && (
          <div className="grid grid-cols-2 gap-4 mt-4">
            {data.images.map((image, index) => (
              <div key={index} className="relative group">
                <img
                  src={URL.createObjectURL(image)}
                  alt={`Upload ${index + 1}`}
                  className="object-cover w-full h-32 border rounded-lg border-green-500/20"
                />
                <button
                  onClick={() => removeImage(index)}
                  className="absolute p-1 text-white transition-opacity bg-red-500 rounded-full opacity-0 top-2 right-2 group-hover:opacity-100"
                >
                  <X className="w-3 h-3" />
                </button>
                <input
                  type="text"
                  value={data.imageDescriptions[index] || ''}
                  onChange={(e) => updateImageDescription(index, e.target.value)}
                  placeholder="Describe this image..."
                  className="w-full px-2 py-1 mt-2 text-xs text-white placeholder-gray-500 border rounded bg-gray-800/50 border-gray-600/50 focus:outline-none focus:ring-1 focus:ring-green-500/50"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
