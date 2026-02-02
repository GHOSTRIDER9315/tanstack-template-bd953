import { PlusCircle, MessageCircle, Trash2, Edit2, GraduationCap, Home } from 'lucide-react';

interface SidebarProps {
  conversations: Array<{ id: string; title: string }>;
  currentConversationId: string | null;
  handleNewChat: () => void;
  setCurrentConversationId: (id: string | null) => void;
  handleDeleteChat: (id: string) => void;
  editingChatId: string | null;
  setEditingChatId: (id: string | null) => void;
  editingTitle: string;
  setEditingTitle: (title: string) => void;
  handleUpdateChatTitle: (id: string, title: string) => void;
}

export const Sidebar = ({
  conversations,
  currentConversationId,
  handleNewChat,
  setCurrentConversationId,
  handleDeleteChat,
  editingChatId,
  setEditingChatId,
  editingTitle,
  setEditingTitle,
  handleUpdateChatTitle
}: SidebarProps) => (
  <div className="flex flex-col w-64 bg-gray-800 border-r border-gray-700">
    {/* Logo/Brand */}
    <div className="p-4 border-b border-gray-700">
      <button
        onClick={() => setCurrentConversationId(null)}
        className="flex items-center gap-2 mb-4 transition-opacity hover:opacity-80"
      >
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
          <GraduationCap className="w-5 h-5 text-white" />
        </div>
        <span className="text-lg font-bold text-transparent bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text">
          JG AI
        </span>
      </button>
      <button
        onClick={handleNewChat}
        className="flex items-center justify-center w-full gap-2 px-3 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-purple-500 to-pink-600 hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-purple-500"
      >
        <PlusCircle className="w-4 h-4" />
        New Chat
      </button>
    </div>

    {/* Home Button */}
    <button
      onClick={() => setCurrentConversationId(null)}
      className={`flex items-center gap-3 px-3 py-2 mx-2 mt-2 rounded-lg transition-colors ${
        !currentConversationId ? 'bg-purple-500/20 text-purple-300' : 'text-gray-400 hover:bg-gray-700/50 hover:text-white'
      }`}
    >
      <Home className="w-4 h-4" />
      <span className="text-sm font-medium">Home</span>
    </button>

    {/* Chat List */}
    <div className="flex-1 mt-2 overflow-y-auto">
      <div className="px-3 py-2 text-xs font-medium tracking-wider text-gray-500 uppercase">
        Chat History
      </div>
      {conversations.length === 0 ? (
        <p className="px-3 py-2 text-sm text-gray-500">No conversations yet</p>
      ) : (
        conversations.map((chat) => (
          <div
            key={chat.id}
            className={`group flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-700/50 ${
              chat.id === currentConversationId ? 'bg-gray-700/50' : ''
            }`}
            onClick={() => setCurrentConversationId(chat.id)}
          >
            <MessageCircle className="w-4 h-4 text-gray-400" />
            {editingChatId === chat.id ? (
              <input
                type="text"
                value={editingTitle}
                onChange={(e) => setEditingTitle(e.target.value)}
                onFocus={(e) => e.target.select()}
                onBlur={() => {
                  if (editingTitle.trim()) {
                    handleUpdateChatTitle(chat.id, editingTitle)
                  }
                  setEditingChatId(null)
                  setEditingTitle('')
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && editingTitle.trim()) {
                    handleUpdateChatTitle(chat.id, editingTitle)
                  } else if (e.key === 'Escape') {
                    setEditingChatId(null)
                    setEditingTitle('')
                  }
                }}
                className="flex-1 text-sm text-white bg-transparent focus:outline-none"
                autoFocus
              />
            ) : (
              <span className="flex-1 text-sm text-gray-300 truncate">
                {chat.title}
              </span>
            )}
            <div className="items-center hidden gap-1 group-hover:flex">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setEditingChatId(chat.id)
                  setEditingTitle(chat.title)
                }}
                className="p-1 text-gray-400 hover:text-white"
              >
                <Edit2 className="w-3 h-3" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleDeleteChat(chat.id)
                }}
                className="p-1 text-gray-400 hover:text-red-500"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
); 