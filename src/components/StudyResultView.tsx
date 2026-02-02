import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import { Copy, Check, BookOpen } from 'lucide-react';
import { useState } from 'react';

interface StudyResultViewProps {
  content: string;
  mode: string;
  isStreaming?: boolean;
}

const modeLabels: Record<string, { label: string; description: string }> = {
  summary: { label: 'Summary', description: 'Key points and main ideas' },
  notes: { label: 'Study Notes', description: 'Organized notes for review' },
  mindmap: { label: 'Mind Map', description: 'Visual concept connections' },
  explain: { label: 'Explanation', description: 'Simple breakdown of concepts' },
};

export const StudyResultView = ({ content, mode, isStreaming }: StudyResultViewProps) => {
  const [copied, setCopied] = useState(false);
  const modeInfo = modeLabels[mode] || { label: mode, description: '' };

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-white">{modeInfo.label}</h2>
            <p className="text-sm text-gray-400">{modeInfo.description}</p>
          </div>
        </div>
        <button
          onClick={copyToClipboard}
          className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 transition-colors rounded-lg bg-gray-800/50 hover:bg-gray-700/50"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-green-400" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              Copy
            </>
          )}
        </button>
      </div>

      {/* Content */}
      <div className="p-6 border rounded-2xl bg-gray-800/30 border-purple-500/20">
        <div className="prose prose-invert prose-purple max-w-none prose-headings:text-white prose-p:text-gray-300 prose-li:text-gray-300 prose-strong:text-white prose-code:text-purple-300 prose-pre:bg-gray-900/50 prose-pre:border prose-pre:border-gray-700">
          <ReactMarkdown
            rehypePlugins={[rehypeRaw, rehypeSanitize, rehypeHighlight]}
          >
            {content}
          </ReactMarkdown>
          {isStreaming && (
            <span className="inline-block w-2 h-5 ml-1 bg-purple-400 animate-pulse" />
          )}
        </div>
      </div>
    </div>
  );
};
