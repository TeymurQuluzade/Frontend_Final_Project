import {
  Alert,
  Button,
  Card,
  Empty,
  Form,
  Input,
  Spin,
  Tag,
  message,
} from 'antd'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronDown,
  Clock,
  HelpCircle,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Send,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import ChatBubbles from '../components/ChatBubbles'
import {
  useGetMyContactMessagesQuery,
  useMarkRepliesSeenMutation,
  useSendChatReplyMutation,
  useSendContactMessageMutation,
} from '../store/api/apiSlice'
import { useAppSelector } from '../store/hooks'
import type { ContactMessage } from '../types'
import { getErrorMessage } from '../utils/getErrorMessage'

interface ContactFormValues {
  name: string
  email: string
  subject: string
  message: string
}

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

const supportDetails = [
  {
    icon: Mail,
    label: 'Email',
    value: 'support@shopease.com',
  },
  {
    icon: Phone,
    label: 'Phone',
    value: '+1 (555) 123-4567',
  },
  {
    icon: Clock,
    label: 'Business hours',
    value: 'Monday – Friday, 9:00 AM – 6:00 PM',
  },
  {
    icon: MessageSquare,
    label: 'Response time',
    value: 'Within 24 hours on business days',
  },
]

interface Faq {
  question: string
  answer: string
}

const faqs: Faq[] = [
  {
    question: 'How long does shipping take?',
    answer:
      'Most orders are dispatched within 24 hours and arrive within 2–4 business days. During busy sale periods, delivery may take slightly longer — you can follow every step with the tracking number emailed to you.',
  },
  {
    question: 'How much does shipping cost?',
    answer:
      'Express shipping is free on orders over $75. For smaller orders we charge a flat $9.99. The exact amount is always shown in your cart before you confirm payment.',
  },
  {
    question: 'Can I return or exchange an item?',
    answer:
      'Yes. Eligible items can be returned or exchanged within 30 days of delivery as long as they are unused and in their original packaging. Start a return by contacting support with your order number.',
  },
  {
    question: 'Which payment methods do you accept?',
    answer:
      'We accept major credit and debit cards (Visa, Mastercard, Amex), digital wallets such as Apple Pay and Google Pay, and cash on delivery for eligible orders.',
  },
  {
    question: 'How do I track my order?',
    answer:
      'Open My Orders from the navigation bar to see live status updates and a full tracking timeline. Once your parcel ships, a tracking number is added to the order automatically.',
  },
  {
    question: 'How quickly will support reply?',
    answer:
      'Our team typically replies within 24 hours on business days. For urgent order issues, start a support chat below and we will pick it up as soon as possible.',
  },
]

const FaqItem = ({ faq, index }: { faq: Faq; index: number }) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <motion.li
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.35,
        delay: Math.min(index * 0.05, 0.3),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`overflow-hidden rounded-2xl border transition-colors ${
        isOpen
          ? 'border-orange-200 dark:border-orange-900/60 bg-orange-50/50 dark:bg-orange-950/40'
          : 'border-line bg-surface'
      }`}
    >
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left sm:px-5"
      >
        <span className="text-sm font-semibold text-ink">
          {faq.question}
        </span>
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.25 }}
          className={`shrink-0 rounded-full p-1 ${
            isOpen ? 'bg-orange-600 text-white' : 'bg-surface text-slate-500 dark:text-slate-400'
          }`}
        >
          <ChevronDown size={16} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="answer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <p className="px-4 pb-4 text-sm leading-6 text-slate-600 dark:text-slate-300 sm:px-5">
              {faq.answer}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  )
}

interface SupportChatThreadProps {
  contactMessage: ContactMessage
}

const SupportChatThread = ({ contactMessage }: SupportChatThreadProps) => {
  const [draft, setDraft] = useState('')
  const [sendChatReply, { isLoading: isSendingReply }] =
    useSendChatReplyMutation()

  const replies = contactMessage.replies ?? []
  const lastReply = replies.length > 0 ? replies[replies.length - 1] : undefined
  const hasAdminReply = lastReply
    ? lastReply.senderRole === 'admin'
    : Boolean(contactMessage.adminReply)

  const handleSend = async () => {
    const text = draft.trim()

    if (!text) {
      message.warning('Please type a message first')
      return
    }

    try {
      await sendChatReply({ id: contactMessage.id, text }).unwrap()
      setDraft('')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not send your message'))
    }
  }

  return (
    <motion.li
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border border-line p-4 transition-shadow hover:shadow-md sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-ink">
            {contactMessage.subject}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            From {contactMessage.name} ({contactMessage.email}) • Sent{' '}
            {formatDateTime(contactMessage.createdAt)}
          </p>
        </div>
        <Tag
          color={hasAdminReply ? 'green' : 'gold'}
          className="m-0"
        >
          {hasAdminReply ? 'Admin Replied' : 'Awaiting Reply'}
        </Tag>
      </div>

      <div className="mt-4 rounded-2xl bg-canvas p-3 sm:p-4">
        <ChatBubbles contactMessage={contactMessage} />
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
        <Input.TextArea
          autoSize={{ minRows: 1, maxRows: 4 }}
          value={draft}
          placeholder="Type a message to our support team..."
          onChange={(event) => setDraft(event.target.value)}
          className="flex-1"
        />
        <Button
          type="primary"
          icon={<Send size={16} />}
          loading={isSendingReply}
          onClick={handleSend}
          className="min-h-11 w-full sm:w-auto"
        >
          Send
        </Button>
      </div>
    </motion.li>
  )
}

const ContactPage = () => {
  const [form] = Form.useForm<ContactFormValues>()
  const user = useAppSelector((state) => state.auth.user)
  const [sendContactMessage, { isLoading: isSending }] =
    useSendContactMessageMutation()
  const {
    data: myMessages = [],
    isLoading: isMyMessagesLoading,
    isFetching: isMyMessagesFetching,
    isError: isMyMessagesError,
    refetch: refetchMyMessages,
  } = useGetMyContactMessagesQuery(undefined, {
    skip: !user,
    pollingInterval: 10000,
    refetchOnFocus: true,
  })
  const [markRepliesSeen] = useMarkRepliesSeenMutation()
  const hasMarkedSeen = useRef(false)

  const unreadReplyCount = myMessages.filter(
    (contactMessage) =>
      Boolean(contactMessage.adminReply) && !contactMessage.replySeenByUser,
  ).length

  useEffect(() => {
    if (!user) {
      hasMarkedSeen.current = false
      return
    }

    if (unreadReplyCount === 0) {
      hasMarkedSeen.current = false
      return
    }

    if (hasMarkedSeen.current) {
      return
    }

    hasMarkedSeen.current = true
    markRepliesSeen()
      .unwrap()
      .catch(() => {
        hasMarkedSeen.current = false
      })
  }, [markRepliesSeen, unreadReplyCount, user])

  useEffect(() => {
    if (user) {
      form.setFieldsValue({ name: user.name, email: user.email })
    }
  }, [form, user])

  const handleSubmit = async (values: ContactFormValues) => {
    try {
      await sendContactMessage(values).unwrap()
      message.success('Message sent! Our team will get back to you soon.')
      form.resetFields()
    } catch (error) {
      message.error(
        getErrorMessage(
          error,
          'Could not send your message. Please try again.',
        ),
      )
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          Contact us
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Have a question about an order or a product? We are here to help.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <Card variant="outlined" className="h-full shadow-sm">
          <h2 className="text-lg font-semibold text-ink">
            ShopEase customer support
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Reach out to our team using the details below, or send us a message
            and we will get back to you as soon as possible.
          </p>

          <ul className="mt-6 space-y-5">
            {supportDetails.map((detail) => {
              const Icon = detail.icon

              return (
                <li key={detail.label} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400">
                    <Icon size={18} />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      {detail.label}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-ink">
                      {detail.value}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{
            duration: 0.45,
            delay: 0.08,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <Card variant="outlined" className="h-full shadow-sm">
          <h2 className="text-lg font-semibold text-ink">
            Send us a message
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Fill in the form below and our support team will respond shortly.
          </p>

          <Form<ContactFormValues>
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={{
              name: user?.name ?? '',
              email: user?.email ?? '',
            }}
            onFinish={handleSubmit}
            className="mt-6"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Form.Item
                name="name"
                label="Name"
                rules={[{ required: true, message: 'Please enter your name' }]}
              >
                <Input placeholder="Your name" autoComplete="name" />
              </Form.Item>

              <Form.Item
                name="email"
                label="Email"
                rules={[
                  { required: true, message: 'Please enter your email' },
                  {
                    type: 'email',
                    message: 'Please enter a valid email address',
                  },
                ]}
              >
                <Input placeholder="you@example.com" autoComplete="email" />
              </Form.Item>
            </div>

            <Form.Item
              name="subject"
              label="Subject"
              rules={[
                { required: true, message: 'Please enter a subject' },
              ]}
            >
              <Input placeholder="How can we help?" />
            </Form.Item>

            <Form.Item
              name="message"
              label="Message"
              rules={[
                { required: true, message: 'Please enter your message' },
              ]}
            >
              <Input.TextArea
                rows={6}
                placeholder="Tell us more about your question or issue"
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              loading={isSending}
              icon={<Send size={16} />}
            >
              Send message
            </Button>
          </Form>
          </Card>
        </motion.div>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400">
            <HelpCircle size={20} />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-ink">
              Frequently asked questions
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Quick answers about shipping, returns, payments, and tracking.
            </p>
          </div>
        </div>

        <ul className="mt-5 space-y-3">
          {faqs.map((faq, index) => (
            <FaqItem key={faq.question} faq={faq} index={index} />
          ))}
        </ul>
      </motion.section>

      {user && (
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <Card variant="outlined" className="shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-ink">
                My Support Chats
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Continue the conversation with our support team. Replies stay
                here until an admin closes the chat.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {!isMyMessagesLoading && (
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  {myMessages.length} chat
                  {myMessages.length === 1 ? '' : 's'}
                </span>
              )}
              <Button
                icon={<RefreshCw size={16} />}
                loading={isMyMessagesFetching}
                onClick={() => refetchMyMessages()}
              >
                Refresh
              </Button>
            </div>
          </div>

          {isMyMessagesLoading ? (
            <div className="flex justify-center py-10">
              <Spin />
            </div>
          ) : isMyMessagesError ? (
            <Alert
              type="error"
              showIcon
              message="Could not load your chats"
              description="Please refresh the page and try again."
              className="mt-4"
            />
          ) : myMessages.length === 0 ? (
            <Empty
              className="mt-6"
              description="You haven't started any support chats yet"
            />
          ) : (
            <ul className="mt-6 space-y-4">
              {myMessages.map((contactMessage) => (
                <SupportChatThread
                  key={contactMessage.id}
                  contactMessage={contactMessage}
                />
              ))}
            </ul>
          )}
          </Card>
        </motion.div>
      )}
    </div>
  )
}

export default ContactPage
