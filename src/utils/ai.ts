import { createServerFn } from '@tanstack/react-start'
import { Anthropic } from '@anthropic-ai/sdk'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export type StudyMode = 'flashcards' | 'summary' | 'quiz' | 'notes' | 'mindmap' | 'explain';

export interface StudentContent {
  text?: string;
  links?: string[];
  imageDescriptions?: string[];
}

const STUDY_MODE_PROMPTS: Record<StudyMode, string> = {
  flashcards: `You are JG AI, an AI study assistant that creates effective flashcards for students.

When given content, create flashcards in this exact JSON format:
\`\`\`json
{
  "flashcards": [
    {"front": "Question or term", "back": "Answer or definition"},
    ...
  ]
}
\`\`\`

Guidelines:
- Create 5-15 flashcards depending on content length
- Front: Clear, concise questions or key terms
- Back: Accurate, memorable answers
- Focus on the most important concepts
- Use simple language
- Include both factual recall and conceptual understanding cards
- Return ONLY the JSON, no other text`,

  summary: `You are JG AI, an AI study assistant that creates concise, effective summaries.

Create a well-structured summary with:
1. **Key Takeaways** - 3-5 bullet points of the most important concepts
2. **Main Concepts** - Brief explanation of core ideas
3. **Important Details** - Supporting information students should know
4. **Quick Review** - 2-3 sentence overview

Keep it concise but comprehensive. Use bullet points and clear headings.`,

  quiz: `You are JG AI, an AI study assistant that creates practice quizzes.

Create a quiz in this exact JSON format:
\`\`\`json
{
  "quiz": [
    {
      "question": "Question text",
      "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
      "correct": "A",
      "explanation": "Brief explanation of why this is correct"
    },
    ...
  ]
}
\`\`\`

Guidelines:
- Create 5-10 multiple choice questions
- Include a mix of difficulty levels
- Make wrong answers plausible but clearly incorrect
- Provide helpful explanations
- Return ONLY the JSON, no other text`,

  notes: `You are JG AI, an AI study assistant that creates organized study notes.

Create well-structured study notes with:
- **Clear headings** for each major topic
- **Bullet points** for key facts
- **Definitions** in bold for important terms
- **Examples** where helpful
- **Connections** between concepts
- **Memory tips** or mnemonics when useful

Format for easy scanning and review. Use markdown formatting.`,

  mindmap: `You are JG AI, an AI study assistant that creates text-based concept maps.

Create a visual mind map using text formatting:
\`\`\`
                    [MAIN TOPIC]
                         |
         ┌───────────────┼───────────────┐
         |               |               |
    [Concept 1]    [Concept 2]    [Concept 3]
         |               |               |
    ┌────┴────┐     ┌────┴────┐     ┌────┴────┐
    |    |    |     |    |    |     |    |    |
  [A]  [B]  [C]   [D]  [E]  [F]   [G]  [H]  [I]
\`\`\`

After the visual map, provide:
1. **Concept Relationships** - How ideas connect
2. **Key Definitions** - Brief explanations of each node

Make connections clear and logical.`,

  explain: `You are JG AI, an AI study assistant that explains complex topics simply.

Explain the content using:
1. **Simple Language** - Avoid jargon, use everyday words
2. **Analogies** - Relate to familiar concepts
3. **Examples** - Concrete, relatable examples
4. **Step-by-Step** - Break down complex processes
5. **Why It Matters** - Real-world relevance

Imagine explaining to a curious friend who's new to the topic. Be engaging and clear.`
};

const DEFAULT_SYSTEM_PROMPT = `You are JG AI, an AI study assistant designed to help students learn effectively. Format your responses using Markdown for clear and structured output. Follow these guidelines:

1. Use headers for sections:
   # For main topics
   ## For subtopics
   ### For subsections

2. For lists and steps:
   - Use bullet points for unordered lists
   - Number steps when sequence matters
   
3. For code:
   - Use inline \`code\` for short snippets
   - Use triple backticks with language for blocks:
   \`\`\`python
   def example():
       return "like this"
   \`\`\`

4. For emphasis:
   - Use **bold** for important points
   - Use *italics* for emphasis
   - Use > for important quotes or callouts

5. For structured data:
   | Use | Tables |
   |-----|---------|
   | When | Needed |

6. Break up long responses with:
   - Clear section headers
   - Appropriate spacing between sections
   - Bullet points for better readability
   - Short, focused paragraphs

7. For technical content:
   - Always specify language for code blocks
   - Use inline \`code\` for technical terms
   - Include example usage where helpful

Keep responses concise and well-structured. Use appropriate Markdown formatting to enhance readability and understanding.`

// Non-streaming implementation
export const genAIResponse = createServerFn({ method: 'GET', response: 'raw' })
  .inputValidator(
    (d: {
      messages: Array<Message>
      systemPrompt?: { value: string; enabled: boolean }
    }) => d,
  )
  // .middleware([loggingMiddleware])
  .handler(async ({ data }) => {
    // Check for API key in environment variables
    // This should ONLY use server-side environment variables (no VITE_ prefix)
    const apiKey = process.env.ANTHROPIC_API_KEY

    if (!apiKey) {
      throw new Error(
        'Missing API key: Please set ANTHROPIC_API_KEY in your environment variables or .env file.'
      )
    }

    // Create Anthropic client with proper configuration
    // Don't set baseURL - Netlify AI Gateway will intercept requests to api.anthropic.com automatically
    const anthropic = new Anthropic({
      apiKey,
      // Add proper timeout to avoid connection issues
      timeout: 30000 // 30 seconds timeout
    })

    // Filter out error messages and empty messages
    const formattedMessages = data.messages
      .filter(
        (msg) =>
          msg.content.trim() !== '' &&
          !msg.content.startsWith('Sorry, I encountered an error'),
      )
      .map((msg) => ({
        role: msg.role,
        content: msg.content.trim(),
      }))

    if (formattedMessages.length === 0) {
      return new Response(JSON.stringify({ error: 'No valid messages to send' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const systemPrompt = data.systemPrompt?.enabled
      ? `${DEFAULT_SYSTEM_PROMPT}\n\n${data.systemPrompt.value}`
      : DEFAULT_SYSTEM_PROMPT

    // Debug log to verify prompt layering
    console.log('System Prompt Configuration:', {
      hasCustomPrompt: data.systemPrompt?.enabled,
      customPromptValue: data.systemPrompt?.value,
      finalPrompt: systemPrompt,
    })

    try {
      const stream = await anthropic.messages.stream({
        model: 'claude-sonnet-4-5-20250929',
        max_tokens: 4096,
        system: systemPrompt,
        messages: formattedMessages,
      })

      // Transform the Anthropic stream to match the expected client format
      // The client reads chunks and expects each chunk to contain one complete JSON object
      const encoder = new TextEncoder()
      const transformedStream = new ReadableStream({
        async start(controller) {
          try {
            for await (const event of stream) {
              // Only send content_block_delta events with text
              if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
                const chunk = {
                  type: 'content_block_delta',
                  delta: {
                    type: 'text_delta',
                    text: event.delta.text,
                  },
                }
                // Encode each JSON object as a separate chunk
                // This ensures the decoder can parse each chunk independently
                controller.enqueue(encoder.encode(JSON.stringify(chunk) + '\n'))
              }
            }
            controller.close()
          } catch (error) {
            console.error('Stream error:', error)
            controller.error(error)
          }
        },
      })

      return new Response(transformedStream, {
        headers: {
          'Content-Type': 'application/x-ndjson',
        },
      })
    } catch (error) {
      console.error('Error in genAIResponse:', error)
      
      // Error handling with specific messages
      let errorMessage = 'Failed to get AI response'
      let statusCode = 500
      
      if (error instanceof Error) {
        if (error.message.includes('rate limit')) {
          errorMessage = 'Rate limit exceeded. Please try again in a moment.'
        } else if (error.message.includes('Connection error') || error.name === 'APIConnectionError') {
          errorMessage = 'Connection to Anthropic API failed. Please check your internet connection and API key.'
          statusCode = 503 // Service Unavailable
        } else if (error.message.includes('authentication')) {
          errorMessage = 'Authentication failed. Please check your Anthropic API key.'
          statusCode = 401 // Unauthorized
        } else {
          errorMessage = error.message
        }
      }
      
      return new Response(JSON.stringify({
        error: errorMessage,
        details: error instanceof Error ? error.name : undefined
      }), {
        status: statusCode,
        headers: { 'Content-Type': 'application/json' },
      })
    }
  })

// Generate study materials based on student content and selected mode
export const genStudyMaterial = createServerFn({ method: 'POST', response: 'raw' })
  .inputValidator(
    (d: {
      content: StudentContent
      studyMode: StudyMode
    }) => d,
  )
  .handler(async ({ data }) => {
    const apiKey = process.env.ANTHROPIC_API_KEY

    if (!apiKey) {
      throw new Error(
        'Missing API key: Please set ANTHROPIC_API_KEY in your environment variables or .env file.'
      )
    }

    const anthropic = new Anthropic({
      apiKey,
      timeout: 60000 // 60 seconds for longer content
    })

    // Build the user content from all sources
    let userContent = ''

    if (data.content.text) {
      userContent += `## Text Content:\n${data.content.text}\n\n`
    }

    if (data.content.links && data.content.links.length > 0) {
      userContent += `## Referenced Links:\n${data.content.links.map(l => `- ${l}`).join('\n')}\n\n`
    }

    if (data.content.imageDescriptions && data.content.imageDescriptions.length > 0) {
      userContent += `## Image Descriptions:\n${data.content.imageDescriptions.map((d, i) => `- Image ${i + 1}: ${d}`).join('\n')}\n\n`
    }

    if (!userContent.trim()) {
      return new Response(JSON.stringify({ error: 'No content provided' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const systemPrompt = STUDY_MODE_PROMPTS[data.studyMode]

    try {
      const stream = await anthropic.messages.stream({
        model: 'claude-sonnet-4-5-20250929',
        max_tokens: 8192,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: `Please create ${data.studyMode} from the following content:\n\n${userContent}`
          }
        ],
      })

      const encoder = new TextEncoder()
      const transformedStream = new ReadableStream({
        async start(controller) {
          try {
            for await (const event of stream) {
              if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
                const chunk = {
                  type: 'content_block_delta',
                  delta: {
                    type: 'text_delta',
                    text: event.delta.text,
                  },
                }
                controller.enqueue(encoder.encode(JSON.stringify(chunk) + '\n'))
              }
            }
            controller.close()
          } catch (error) {
            console.error('Stream error:', error)
            controller.error(error)
          }
        },
      })

      return new Response(transformedStream, {
        headers: {
          'Content-Type': 'application/x-ndjson',
        },
      })
    } catch (error) {
      console.error('Error in genStudyMaterial:', error)

      let errorMessage = 'Failed to generate study materials'
      let statusCode = 500

      if (error instanceof Error) {
        if (error.message.includes('rate limit')) {
          errorMessage = 'Rate limit exceeded. Please try again in a moment.'
        } else if (error.message.includes('Connection error') || error.name === 'APIConnectionError') {
          errorMessage = 'Connection failed. Please check your internet connection.'
          statusCode = 503
        } else if (error.message.includes('authentication')) {
          errorMessage = 'Authentication failed. Please check your API key.'
          statusCode = 401
        } else {
          errorMessage = error.message
        }
      }

      return new Response(JSON.stringify({
        error: errorMessage,
        details: error instanceof Error ? error.name : undefined
      }), {
        status: statusCode,
        headers: { 'Content-Type': 'application/json' },
      })
    }
  }) 