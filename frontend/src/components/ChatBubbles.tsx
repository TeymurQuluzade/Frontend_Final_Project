import { motion } from 'framer-motion'
import type { ContactMessage } from '../types'

const formatChatTime = (value: string) =>
  new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

interface ChatBubblesProps {
  contactMessage: ContactMessage
}

const ChatBubbles = ({ contactMessage }: ChatBubblesProps) => {
  const messages = [
    {
      id: `initial-${contactMessage.id}`,
      senderRole: 'user' as const,
      senderName: contactMessage.name,
      text: contactMessage.message,
      createdAt: contactMessage.createdAt,
    },
    ...(contactMessage.replies ?? []),
  ]

  return (
    <div className="space-y-3">
      {messages.map((message, index) => {
        const isUser = message.senderRole === 'user'

        return (
          <motion.div
            key={message.id}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: 0.3,
              delay: Math.min(index * 0.05, 0.3),
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                isUser
                  ? 'rounded-br-md bg-orange-600 text-white'
                  : 'rounded-bl-md border border-emerald-100 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
              }`}
            >
              <div
                className={`flex flex-wrap items-center gap-2 text-[11px] ${
                  isUser ? 'text-orange-100' : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                <span className="font-semibold">{message.senderName}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                    isUser
                      ? 'bg-white/15 text-orange-50'
                      : 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {isUser ? 'Customer' : 'Support'}
                </span>
              </div>

              <p className="mt-1 whitespace-pre-line break-words">
                {message.text}
              </p>

              <p
                className={`mt-1 text-[10px] ${
                  isUser ? 'text-orange-200' : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {formatChatTime(message.createdAt)}
              </p>
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}

export default ChatBubbles
