import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { Settings, ArrowLeft, Sparkles, GraduationCap, BookOpen } from 'lucide-react'
import {
  SettingsDialog,
  ChatMessage,
  LoadingIndicator,
  ChatInput,
  Sidebar,
  TopBanner,
  StudentDataInput,
  StudyModeSelector,
  FlashcardView,
  QuizView,
  StudyResultView,
} from '../components'
import type { StudentData, StudyMode, Flashcard, QuizQuestion } from '../components'
import { useConversations, useAppState, store, actions } from '../store'
import { genAIResponse, genStudyMaterial, type Message } from '../utils'

type ViewState = 'welcome' | 'input' | 'generating' | 'result' | 'chat';

function Home() {
  const {
    conversations,
    currentConversationId,
    currentConversation,
    setCurrentConversationId,
    createNewConversation,
    updateConversationTitle,
    deleteConversation,
    addMessage,
  } = useConversations()

  const { isLoading, setLoading, getActivePrompt } = useAppState()

  // Memoize messages to prevent unnecessary re-renders
  const messages = useMemo(() => currentConversation?.messages || [], [currentConversation]);

  // View state
  const [viewState, setViewState] = useState<ViewState>('welcome')

  // Student data state
  const [studentData, setStudentData] = useState<StudentData>({
    text: '',
    links: [],
    images: [],
    imageDescriptions: [],
  })
  const [selectedMode, setSelectedMode] = useState<StudyMode | null>(null)

  // Generated content state
  const [generatedContent, setGeneratedContent] = useState<string>('')
  const [flashcards, setFlashcards] = useState<Flashcard[]>([])
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([])

  // Chat state
  const [input, setInput] = useState('')
  const [editingChatId, setEditingChatId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const [pendingMessage, setPendingMessage] = useState<Message | null>(null)
  const [error, setError] = useState<string | null>(null);

  const scrollToBottom = useCallback((smooth: boolean = false) => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto'
      })
    }
  }, []);

  // Scroll to bottom when messages change or loading state changes
  useEffect(() => {
    scrollToBottom(false)
  }, [messages, scrollToBottom])

  // Smooth scroll during streaming
  useEffect(() => {
    if (pendingMessage && isLoading) {
      scrollToBottom(true)
    }
  }, [pendingMessage, isLoading, scrollToBottom])

  const createTitleFromInput = useCallback((text: string) => {
    const words = text.trim().split(/\s+/)
    const firstThreeWords = words.slice(0, 3).join(' ')
    return firstThreeWords + (words.length > 3 ? '...' : '')
  }, []);

  // Check if student has added any content
  const hasContent = studentData.text.trim() || studentData.links.length > 0 || studentData.images.length > 0;

  // Start creating study materials
  const handleCreateStudyMaterial = async () => {
    if (!selectedMode || !hasContent) return;

    setViewState('generating');
    setLoading(true);
    setError(null);
    setGeneratedContent('');

    try {
      const response = await genStudyMaterial({
        data: {
          content: {
            text: studentData.text || undefined,
            links: studentData.links.length > 0 ? studentData.links : undefined,
            imageDescriptions: studentData.imageDescriptions.filter(d => d.trim()).length > 0
              ? studentData.imageDescriptions.filter(d => d.trim())
              : undefined,
          },
          studyMode: selectedMode,
        },
      });

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No reader found in response');
      }

      const decoder = new TextDecoder();
      let fullContent = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim()) {
            try {
              const json = JSON.parse(line);
              if (json.type === 'content_block_delta' && json.delta?.text) {
                fullContent += json.delta.text;
                setGeneratedContent(fullContent);
              }
            } catch (e) {
              console.error('Error parsing streaming response:', e);
            }
          }
        }
      }

      // Parse structured content for flashcards and quiz
      if (selectedMode === 'flashcards') {
        try {
          const jsonMatch = fullContent.match(/```json\s*([\s\S]*?)\s*```/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[1]);
            setFlashcards(parsed.flashcards || []);
          }
        } catch (e) {
          console.error('Error parsing flashcards:', e);
        }
      } else if (selectedMode === 'quiz') {
        try {
          const jsonMatch = fullContent.match(/```json\s*([\s\S]*?)\s*```/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[1]);
            setQuizQuestions(parsed.quiz || []);
          }
        } catch (e) {
          console.error('Error parsing quiz:', e);
        }
      }

      setViewState('result');
    } catch (error) {
      console.error('Error generating study material:', error);
      setError(error instanceof Error ? error.message : 'Failed to generate study materials');
      setViewState('input');
    } finally {
      setLoading(false);
    }
  };

  // Reset to start over
  const handleStartOver = () => {
    setViewState('welcome');
    setStudentData({
      text: '',
      links: [],
      images: [],
      imageDescriptions: [],
    });
    setSelectedMode(null);
    setGeneratedContent('');
    setFlashcards([]);
    setQuizQuestions([]);
    setError(null);
  };

  // Helper function to process AI response
  const processAIResponse = useCallback(async (conversationId: string, userMessage: Message) => {
    try {
      // Get active prompt
      const activePrompt = getActivePrompt(store.state)
      let systemPrompt
      if (activePrompt) {
        systemPrompt = {
          value: activePrompt.content,
          enabled: true,
        }
      }

      // Get AI response
      const response = await genAIResponse({
        data: {
          messages: [...messages, userMessage],
          systemPrompt,
        },
      })

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('No reader found in response')
      }

      const decoder = new TextDecoder()

      let done = false
      let newMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant' as const,
        content: '',
      }
      let buffer = '' // Buffer to accumulate partial JSON chunks
      let pendingTextQueue: string[] = [] // Queue of text chunks to render
      let isRendering = false

      // Smooth character-by-character rendering with adaptive speed
      const renderTextSmoothly = async () => {
        if (isRendering) return
        isRendering = true

        while (pendingTextQueue.length > 0) {
          const chunk = pendingTextQueue.shift()!

          // Adaptive rendering: faster for code blocks, smoother for regular text
          const isCodeBlock = newMessage.content.includes('```') &&
                             newMessage.content.split('```').length % 2 === 0

          // Characters per frame and delay based on content type
          const charsPerFrame = isCodeBlock ? 5 : 2 // Faster for code
          const delay = isCodeBlock ? 2 : 5 // Shorter delay for code

          for (let i = 0; i < chunk.length; i += charsPerFrame) {
            const slice = chunk.slice(i, i + charsPerFrame)
            newMessage = {
              ...newMessage,
              content: newMessage.content + slice,
            }
            setPendingMessage({ ...newMessage })

            // Dynamic delay for natural typing rhythm
            // ~200-400 chars per second for text, ~500 chars per second for code
            await new Promise(resolve => setTimeout(resolve, delay))
          }
        }

        isRendering = false
      }

      const scheduleUIUpdate = (text: string) => {
        pendingTextQueue.push(text)
        renderTextSmoothly()
      }

      while (!done) {
        const out = await reader.read()
        done = out.done
        if (!done && out.value) {
          // Decode the chunk and add to buffer
          buffer += decoder.decode(out.value, { stream: true })

          // Split by newlines to get complete JSON objects
          const lines = buffer.split('\n')

          // Keep the last incomplete line in the buffer
          buffer = lines.pop() || ''

          // Process each complete line
          for (const line of lines) {
            if (line.trim()) {
              try {
                const json = JSON.parse(line)
                if (json.type === 'content_block_delta' && json.delta?.text) {
                  scheduleUIUpdate(json.delta.text)
                }
              } catch (e) {
                console.error('Error parsing streaming response:', e, 'Line:', line)
              }
            }
          }
        }
      }

      // Wait for any remaining text to finish rendering
      while (pendingTextQueue.length > 0 || isRendering) {
        await new Promise(resolve => setTimeout(resolve, 50))
      }

      setPendingMessage(null)
      if (newMessage.content.trim()) {
        // Add AI message to Convex
        console.log('Adding AI response to conversation:', conversationId)
        await addMessage(conversationId, newMessage)
      }
    } catch (error) {
      console.error('Error in AI response:', error)
      // Add an error message to the conversation
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant' as const,
        content: 'Sorry, I encountered an error generating a response. Please set the required API keys in your environment variables.',
      }
      await addMessage(conversationId, errorMessage)
    }
  }, [messages, getActivePrompt, addMessage]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const currentInput = input
    setInput('') // Clear input early for better UX
    setLoading(true)
    setError(null)

    const conversationTitle = createTitleFromInput(currentInput)

    try {
      // Create the user message object
      const userMessage: Message = {
        id: Date.now().toString(),
        role: 'user' as const,
        content: currentInput.trim(),
      }

      let conversationId = currentConversationId

      // If no current conversation, create one in Convex first
      if (!conversationId) {
        try {
          console.log('Creating new Convex conversation with title:', conversationTitle)
          // Create a new conversation with our title
          const convexId = await createNewConversation(conversationTitle)

          if (convexId) {
            console.log('Successfully created Convex conversation with ID:', convexId)
            conversationId = convexId

            // Add user message directly to Convex
            console.log('Adding user message to Convex conversation:', userMessage.content)
            await addMessage(conversationId, userMessage)
          } else {
            console.warn('Failed to create Convex conversation, falling back to local')
            // Fallback to local storage if Convex creation failed
            const tempId = Date.now().toString()
            const tempConversation = {
              id: tempId,
              title: conversationTitle,
              messages: [],
            }

            actions.addConversation(tempConversation)
            conversationId = tempId

            // Add user message to local state
            actions.addMessage(conversationId, userMessage)
          }
        } catch (error) {
          console.error('Error creating conversation:', error)
          throw new Error('Failed to create conversation')
        }
      } else {
        // We already have a conversation ID, add message directly to Convex
        console.log('Adding user message to existing conversation:', conversationId)
        await addMessage(conversationId, userMessage)
      }

      // Process with AI after message is stored
      await processAIResponse(conversationId, userMessage)

    } catch (error) {
      console.error('Error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant' as const,
        content: 'Sorry, I encountered an error processing your request.',
      }
      if (currentConversationId) {
        await addMessage(currentConversationId, errorMessage)
      }
      else {
        if (error instanceof Error) {
          setError(error.message)
        } else {
          setError('An unknown error occurred.')
        }
      }
    } finally {
      setLoading(false)
    }
  }, [input, isLoading, createTitleFromInput, currentConversationId, createNewConversation, addMessage, processAIResponse, setLoading]);

  const handleNewChat = useCallback(() => {
    createNewConversation()
  }, [createNewConversation]);

  const handleDeleteChat = useCallback(async (id: string) => {
    await deleteConversation(id)
  }, [deleteConversation]);

  const handleUpdateChatTitle = useCallback(async (id: string, title: string) => {
    await updateConversationTitle(id, title)
    setEditingChatId(null)
    setEditingTitle('')
  }, [updateConversationTitle]);

  // Render content based on view state
  const renderMainContent = () => {
    // If in chat mode (conversation selected)
    if (currentConversationId && viewState !== 'welcome') {
      return (
        <>
          {/* Messages */}
          <div
            ref={messagesContainerRef}
            className="flex-1 pb-24 overflow-y-auto messages-container"
          >
            <div className="w-full max-w-3xl px-4 mx-auto">
              {[...messages, pendingMessage]
                .filter((message): message is Message => message !== null)
                .map((message) => (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    isStreaming={message === pendingMessage && isLoading}
                  />
                ))}
              {isLoading && <LoadingIndicator />}
            </div>
          </div>

          {/* Input */}
          <ChatInput
            input={input}
            setInput={setInput}
            handleSubmit={handleSubmit}
            isLoading={isLoading}
          />
        </>
      );
    }

    switch (viewState) {
      case 'welcome':
        return (
          <div className="flex items-center justify-center flex-1 px-4">
            <div className="w-full max-w-4xl mx-auto text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 mb-6 rounded-full bg-gradient-to-br from-purple-500 to-pink-500">
                <GraduationCap className="w-10 h-10 text-white" />
              </div>
              <h1 className="mb-4 text-5xl font-bold text-transparent md:text-6xl bg-gradient-to-r from-purple-400 via-pink-500 to-red-500 bg-clip-text">
                JG AI
              </h1>
              <p className="max-w-2xl mx-auto mb-8 text-lg text-gray-400">
                Your AI-powered study companion. Upload your notes, links, or images and let AI create
                flashcards, summaries, quizzes, and more to help you learn effectively.
              </p>

              <div className="grid max-w-2xl gap-4 mx-auto md:grid-cols-2">
                <button
                  onClick={() => setViewState('input')}
                  className="flex items-center gap-4 p-6 text-left transition-all duration-200 border border-purple-500/20 rounded-2xl bg-gradient-to-br from-purple-900/30 to-pink-900/30 hover:border-purple-500/50 hover:scale-[1.02] group"
                >
                  <div className="flex-shrink-0 p-3 rounded-xl bg-purple-500/20 group-hover:bg-purple-500/30">
                    <Sparkles className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Create Study Materials</h3>
                    <p className="text-sm text-gray-400">
                      Turn your content into flashcards, quizzes, and more
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setViewState('chat');
                    handleNewChat();
                  }}
                  className="flex items-center gap-4 p-6 text-left transition-all duration-200 border border-blue-500/20 rounded-2xl bg-gradient-to-br from-blue-900/30 to-cyan-900/30 hover:border-blue-500/50 hover:scale-[1.02] group"
                >
                  <div className="flex-shrink-0 p-3 rounded-xl bg-blue-500/20 group-hover:bg-blue-500/30">
                    <BookOpen className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Chat with AI Tutor</h3>
                    <p className="text-sm text-gray-400">
                      Ask questions and get help understanding topics
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        );

      case 'input':
        return (
          <div className="flex-1 px-4 py-8 overflow-y-auto">
            <div className="w-full max-w-3xl mx-auto">
              <button
                onClick={handleStartOver}
                className="flex items-center gap-2 mb-6 text-gray-400 transition-colors hover:text-white"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>

              <h2 className="mb-2 text-2xl font-bold text-white">Add Your Study Material</h2>
              <p className="mb-8 text-gray-400">
                Paste text, add links, or upload images of your notes. Then choose what you want to create.
              </p>

              <div className="space-y-8">
                <StudentDataInput data={studentData} onChange={setStudentData} />

                {hasContent && (
                  <>
                    <hr className="border-gray-700" />
                    <StudyModeSelector selectedMode={selectedMode} onSelectMode={setSelectedMode} />
                  </>
                )}

                {selectedMode && hasContent && (
                  <button
                    onClick={handleCreateStudyMaterial}
                    disabled={isLoading}
                    className="w-full py-4 text-lg font-semibold text-white transition-all duration-200 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.01]"
                  >
                    <span className="flex items-center justify-center gap-2">
                      <Sparkles className="w-5 h-5" />
                      Generate {selectedMode.charAt(0).toUpperCase() + selectedMode.slice(1)}
                    </span>
                  </button>
                )}

                {error && (
                  <div className="p-4 text-red-400 border border-red-500/20 rounded-xl bg-red-900/20">
                    {error}
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      case 'generating':
        return (
          <div className="flex flex-col items-center justify-center flex-1 px-4">
            <div className="w-16 h-16 mb-6 border-4 border-purple-500 rounded-full border-t-transparent animate-spin" />
            <h2 className="mb-2 text-xl font-semibold text-white">Creating your study materials...</h2>
            <p className="text-gray-400">This may take a moment</p>
            {generatedContent && (
              <div className="w-full max-w-2xl p-4 mt-8 overflow-hidden border rounded-xl bg-gray-800/30 border-purple-500/20">
                <p className="text-sm text-gray-300 line-clamp-3">{generatedContent.slice(0, 200)}...</p>
              </div>
            )}
          </div>
        );

      case 'result':
        return (
          <div className="flex-1 px-4 py-8 overflow-y-auto">
            <div className="w-full max-w-3xl mx-auto">
              <button
                onClick={handleStartOver}
                className="flex items-center gap-2 mb-6 text-gray-400 transition-colors hover:text-white"
              >
                <ArrowLeft className="w-4 h-4" />
                Create New
              </button>

              {selectedMode === 'flashcards' && flashcards.length > 0 ? (
                <FlashcardView flashcards={flashcards} />
              ) : selectedMode === 'quiz' && quizQuestions.length > 0 ? (
                <QuizView quiz={quizQuestions} />
              ) : (
                <StudyResultView content={generatedContent} mode={selectedMode || 'summary'} />
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="relative flex h-screen bg-gray-900">
      {/* Settings Button */}
      <div className="absolute z-50 top-5 right-5">
        <button
          onClick={() => setIsSettingsOpen(true)}
          className="flex items-center justify-center w-10 h-10 text-white transition-opacity rounded-full bg-gradient-to-r from-purple-500 to-pink-600 hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-purple-500"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {/* Sidebar */}
      <Sidebar
        conversations={conversations}
        currentConversationId={currentConversationId}
        handleNewChat={() => {
          handleNewChat();
          setViewState('chat');
        }}
        setCurrentConversationId={(id) => {
          setCurrentConversationId(id);
          if (id) setViewState('chat');
        }}
        handleDeleteChat={handleDeleteChat}
        editingChatId={editingChatId}
        setEditingChatId={setEditingChatId}
        editingTitle={editingTitle}
        setEditingTitle={setEditingTitle}
        handleUpdateChatTitle={handleUpdateChatTitle}
      />

      {/* Main Content */}
      <div className="flex flex-col flex-1">
        <TopBanner />
        {error && viewState === 'chat' && (
          <p className="w-full max-w-3xl p-4 mx-auto font-bold text-orange-500">{error}</p>
        )}
        {renderMainContent()}
      </div>

      {/* Settings Dialog */}
      <SettingsDialog
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  )
}

export const Route = createFileRoute('/')({
  component: Home,
})
