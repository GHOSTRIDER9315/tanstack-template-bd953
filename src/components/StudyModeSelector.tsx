import { BookOpen, FileText, HelpCircle, StickyNote, GitBranch, Lightbulb } from 'lucide-react';
import type { StudyMode } from './StudentDataInput';

interface StudyModeSelectorProps {
  selectedMode: StudyMode | null;
  onSelectMode: (mode: StudyMode) => void;
}

const studyModes: { mode: StudyMode; label: string; description: string; icon: typeof BookOpen; color: string }[] = [
  {
    mode: 'flashcards',
    label: 'Flashcards',
    description: 'Create interactive flashcards for memorization',
    icon: BookOpen,
    color: 'from-orange-500 to-red-500',
  },
  {
    mode: 'summary',
    label: 'Summary',
    description: 'Get a concise summary of key points',
    icon: FileText,
    color: 'from-blue-500 to-cyan-500',
  },
  {
    mode: 'quiz',
    label: 'Quiz Me',
    description: 'Generate practice questions to test knowledge',
    icon: HelpCircle,
    color: 'from-purple-500 to-pink-500',
  },
  {
    mode: 'notes',
    label: 'Study Notes',
    description: 'Create organized study notes',
    icon: StickyNote,
    color: 'from-yellow-500 to-orange-500',
  },
  {
    mode: 'mindmap',
    label: 'Mind Map',
    description: 'Generate a visual concept map',
    icon: GitBranch,
    color: 'from-green-500 to-teal-500',
  },
  {
    mode: 'explain',
    label: 'Explain It',
    description: 'Get simple explanations of complex topics',
    icon: Lightbulb,
    color: 'from-indigo-500 to-purple-500',
  },
];

export const StudyModeSelector = ({ selectedMode, onSelectMode }: StudyModeSelectorProps) => {
  return (
    <div>
      <h3 className="mb-4 text-lg font-semibold text-white">What would you like to create?</h3>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {studyModes.map(({ mode, label, description, icon: Icon, color }) => (
          <button
            key={mode}
            onClick={() => onSelectMode(mode)}
            className={`relative p-4 text-left transition-all duration-200 border rounded-xl ${
              selectedMode === mode
                ? `border-transparent bg-gradient-to-br ${color} shadow-lg scale-[1.02]`
                : 'border-gray-700 bg-gray-800/50 hover:border-gray-600 hover:bg-gray-800'
            }`}
          >
            <div
              className={`inline-flex p-2 rounded-lg mb-2 ${
                selectedMode === mode ? 'bg-white/20' : `bg-gradient-to-br ${color}`
              }`}
            >
              <Icon className="w-5 h-5 text-white" />
            </div>
            <h4 className="font-medium text-white">{label}</h4>
            <p className={`text-xs mt-1 ${selectedMode === mode ? 'text-white/80' : 'text-gray-400'}`}>
              {description}
            </p>
            {selectedMode === mode && (
              <div className="absolute w-3 h-3 bg-white rounded-full top-3 right-3 animate-pulse" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
