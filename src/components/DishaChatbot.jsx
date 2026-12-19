import React, { useState, useRef, useEffect } from 'react';
import { Send, X, RotateCcw, Sparkles, AlertCircle } from 'lucide-react';
import api from '../services/api.js';
import { useStudentAuth } from '../context/StudentAuthContext.jsx';

const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_SENT = 10;

const STARTER_PROMPTS = [
  'Best courses after Plus Two?',
  'Top entrance exams in India',
  'How to choose the right college?',
  'Career options for Science students'
];

/**
 * Friendly inline SVG robot avatar used on the launcher button, header, and bot replies.
 */
const RobotAvatar = ({ size = 32, darkBg = false }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Antenna */}
    <line
      x1="24"
      y1="6"
      x2="24"
      y2="13"
      stroke={darkBg ? '#ffffff' : '#7c3aed'}
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <circle cx="24" cy="5.5" r="2.8" fill={darkBg ? '#a7f3d0' : '#10b981'} />
    {/* Ears */}
    <rect
      x="6"
      y="20"
      width="4.5"
      height="11"
      rx="2.2"
      fill={darkBg ? 'rgba(255,255,255,0.8)' : '#c4b5fd'}
    />
    <rect
      x="37.5"
      y="20"
      width="4.5"
      height="11"
      rx="2.2"
      fill={darkBg ? 'rgba(255,255,255,0.8)' : '#c4b5fd'}
    />
    {/* Head */}
    <rect
      x="10.5"
      y="13"
      width="27"
      height="25"
      rx="9"
      fill={darkBg ? '#ffffff' : '#f5f3ff'}
      stroke={darkBg ? '#ede9fe' : '#7c3aed'}
      strokeWidth="2.2"
    />
    {/* Visor */}
    <rect x="14.5" y="18.5" width="19" height="11" rx="5" fill="#1e1035" />
    {/* Eyes */}
    <circle cx="20" cy="24" r="2.3" fill="#67e8f9" />
    <circle cx="28" cy="24" r="2.3" fill="#67e8f9" />
    {/* Eye highlights */}
    <circle cx="20.7" cy="23.2" r="0.8" fill="#ffffff" />
    <circle cx="28.7" cy="23.2" r="0.8" fill="#ffffff" />
    {/* Friendly smile */}
    <path
      d="M19.5 33C20.9 34.4 22.4 35 24 35C25.6 35 27.1 34.4 28.5 33"
      stroke="#7c3aed"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Safely renders inline **bold** segments as React nodes (never uses dangerouslySetInnerHTML).
 */
const renderInlineText = (line, keyPrefix) => {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} style={{ fontWeight: 700, color: '#1e1035' }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
};

/**
 * Safely renders assistant text with paragraphs, bullet points, and bold text.
 */
const FormattedMessage = ({ text }) => {
  const lines = String(text || '').split(/\r?\n/);
  const blocks = [];
  let listItems = [];

  const flushList = (keySeed) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul
          key={`list-${keySeed}`}
          style={{
            margin: '0.35rem 0',
            paddingLeft: '1.15rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.28rem'
          }}
        >
          {listItems.map((item, idx) => (
            <li key={`li-${keySeed}-${idx}`} style={{ lineHeight: 1.48 }}>
              {renderInlineText(item, `li-${keySeed}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(index);
      return;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    const numberedMatch = trimmed.match(/^\d+[.)]\s+(.*)$/);

    if (bulletMatch || numberedMatch) {
      listItems.push(bulletMatch ? bulletMatch[1] : numberedMatch[1]);
      return;
    }

    flushList(index);
    blocks.push(
      <p
        key={`p-${index}`}
        style={{
          margin: blocks.length === 0 ? '0' : '0.45rem 0 0',
          lineHeight: 1.5
        }}
      >
        {renderInlineText(trimmed, `p-${index}`)}
      </p>
    );
  });

  flushList('end');

  return <>{blocks}</>;
};

const createWelcomeMessage = (studentName) => {
  const firstName =
    typeof studentName === 'string' && studentName.trim()
      ? studentName.trim().split(/\s+/)[0]
      : '';

  return {
    id: 'welcome',
    role: 'assistant',
    isGreeting: true,
    text: firstName
      ? `Hi ${firstName}! I'm DISHA AI Assistant. Ask me anything about undergraduate courses, colleges, entrance exams, admissions, or career paths in India.`
      : "Hi! I'm DISHA AI Assistant. Ask me anything about undergraduate courses, colleges, entrance exams, admissions, or career paths in India."
  };
};

const DishaChatbot = () => {
  const { student, isAuthenticated: isStudentAuthenticated } = useStudentAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastFailedMessage, setLastFailedMessage] = useState(null);
  const [messages, setMessages] = useState([]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const idCounterRef = useRef(1);

  const welcomeMessage = createWelcomeMessage(isStudentAuthenticated ? student?.name : '');
  const displayMessages = [welcomeMessage, ...messages];

  // Auto-scroll to newest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Allow Escape key to minimize the chat drawer
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const nextId = () => {
    idCounterRef.current += 1;
    return `msg-${idCounterRef.current}`;
  };

  const hasUserConversation = messages.some((m) => m.role === 'user');

  const sendMessage = async (rawText, { isRetry = false } = {}) => {
    const trimmed = String(rawText || '').trim();
    if (!trimmed || isLoading) return;

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(),
          role: 'assistant',
          isError: true,
          text: `Please keep your message under ${MAX_MESSAGE_LENGTH} characters.`
        }
      ]);
      return;
    }

    // Build prior conversation history matching backend contract (max 10 valid turns)
    const historyToSend = messages
      .filter(
        (m) =>
          !m.isGreeting &&
          !m.isError &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string' &&
          m.text.trim()
      )
      .slice(-MAX_HISTORY_SENT)
      .map((m) => ({
        role: m.role,
        text: m.text.trim()
      }));

    // When retrying, avoid duplicating the user's message bubble if it's already shown
    setLastFailedMessage(null);
    if (!isRetry) {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(),
          role: 'user',
          text: trimmed
        }
      ]);
      setInput('');
    } else {
      setMessages((prev) => prev.filter((m) => !m.isError));
    }

    setIsLoading(true);

    try {
      const response = await api.sendChatMessage(trimmed, historyToSend);
      const reply = response?.data?.reply;

      if (typeof reply !== 'string' || !reply.trim()) {
        throw new Error("I couldn't generate a response right now. Please try again.");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: nextId(),
          role: 'assistant',
          text: reply.trim()
        }
      ]);
    } catch (err) {
      const friendlyMessage =
        err?.status === 429
          ? err.message || 'Too many messages sent. Please wait a moment and try again.'
          : err?.message || 'Sorry, I am having trouble answering right now. Please try again.';

      setLastFailedMessage(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(),
          role: 'assistant',
          isError: true,
          text: friendlyMessage
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleTextareaKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleClearChat = () => {
    if (isLoading) return;
    setLastFailedMessage(null);
    setInput('');
    setMessages([]);
  };

  const remainingChars = MAX_MESSAGE_LENGTH - input.length;

  return (
    <div className="disha-chat-launcher-wrap">
      {isOpen && (
        <section
          className="disha-chat-window"
          role="dialog"
          aria-label="DISHA AI Assistant chat window"
        >
          {/* Header */}
          <div
            style={{
              background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
              color: '#ffffff',
              padding: '0.9rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexShrink: 0
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', minWidth: 0 }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.16)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <RobotAvatar size={30} darkBg />
              </div>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    lineHeight: 1.2,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem'
                  }}
                >
                  DISHA AI Assistant
                  <Sparkles size={13} color="#fde68a" />
                </div>
                <div
                  style={{
                    fontSize: '0.73rem',
                    color: '#ede9fe',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    marginTop: '2px'
                  }}
                >
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      backgroundColor: '#34d399',
                      display: 'inline-block'
                    }}
                  />
                  Online • Courses, Colleges &amp; Exams
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
              <button
                type="button"
                className="disha-chat-icon-btn"
                onClick={handleClearChat}
                disabled={isLoading || !hasUserConversation}
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="disha-chat-icon-btn"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                aria-label="Close chat"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '1rem',
              backgroundColor: '#fbfaff',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.8rem'
            }}
          >
            {displayMessages.map((msg) => {
              const isUser = msg.role === 'user';

              if (isUser) {
                return (
                  <div
                    key={msg.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      animation: 'fadeIn 0.2s ease'
                    }}
                  >
                    <div
                      style={{
                        maxWidth: '82%',
                        padding: '0.68rem 0.92rem',
                        borderRadius: '16px 16px 4px 16px',
                        background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
                        color: '#ffffff',
                        fontSize: '0.87rem',
                        lineHeight: 1.48,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        boxShadow: '0 4px 12px rgba(124, 58, 237, 0.2)'
                      }}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.5rem',
                    animation: 'fadeIn 0.2s ease'
                  }}
                >
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '10px',
                      backgroundColor: msg.isError ? '#fff1f2' : '#ffffff',
                      border: msg.isError ? '1px solid #fecdd3' : '1px solid #ede9fe',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px'
                    }}
                  >
                    {msg.isError ? (
                      <AlertCircle size={15} color="#e11d48" />
                    ) : (
                      <RobotAvatar size={22} />
                    )}
                  </div>

                  <div
                    style={{
                      maxWidth: '84%',
                      padding: '0.7rem 0.92rem',
                      borderRadius: '4px 16px 16px 16px',
                      backgroundColor: msg.isError ? '#fff1f2' : '#ffffff',
                      border: msg.isError ? '1px solid #fecdd3' : '1px solid #ede9fe',
                      color: msg.isError ? '#be123c' : '#2d2246',
                      fontSize: '0.86rem',
                      wordBreak: 'break-word',
                      boxShadow: '0 2px 8px rgba(124, 58, 237, 0.05)'
                    }}
                  >
                    <FormattedMessage text={msg.text} />

                    {msg.isError && lastFailedMessage && (
                      <button
                        type="button"
                        onClick={() => sendMessage(lastFailedMessage, { isRetry: true })}
                        disabled={isLoading}
                        style={{
                          marginTop: '0.55rem',
                          padding: '0.3rem 0.65rem',
                          borderRadius: '8px',
                          border: '1px solid #fda4af',
                          backgroundColor: '#ffffff',
                          color: '#be123c',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          fontFamily: 'inherit',
                          cursor: 'pointer'
                        }}
                      >
                        Try again
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Starter Quick Prompts */}
            {!hasUserConversation && !isLoading && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.45rem',
                  paddingLeft: '2.25rem',
                  marginTop: '0.15rem'
                }}
              >
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="disha-chat-chip"
                    onClick={() => sendMessage(prompt)}
                    disabled={isLoading}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Typing Indicator */}
            {isLoading && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  animation: 'fadeIn 0.2s ease'
                }}
                aria-live="polite"
                aria-label="DISHA AI Assistant is thinking"
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '10px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #ede9fe',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <RobotAvatar size={22} />
                </div>
                <div
                  style={{
                    padding: '0.7rem 0.95rem',
                    borderRadius: '4px 16px 16px 16px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #ede9fe',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    boxShadow: '0 2px 8px rgba(124, 58, 237, 0.05)'
                  }}
                >
                  <span className="disha-chat-typing-dot" />
                  <span className="disha-chat-typing-dot" />
                  <span className="disha-chat-typing-dot" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={handleFormSubmit}
            style={{
              padding: '0.75rem 0.85rem',
              borderTop: '1px solid #ede9fe',
              backgroundColor: '#ffffff',
              flexShrink: 0
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleTextareaKeyDown}
                placeholder="Ask about courses, colleges, exams..."
                rows={1}
                maxLength={MAX_MESSAGE_LENGTH}
                disabled={isLoading}
                aria-label="Message DISHA AI Assistant"
                style={{
                  flex: 1,
                  resize: 'none',
                  border: '1.5px solid #e4dcf7',
                  borderRadius: '12px',
                  padding: '0.62rem 0.85rem',
                  fontSize: '0.86rem',
                  fontFamily: 'inherit',
                  lineHeight: 1.4,
                  color: '#1e1035',
                  backgroundColor: '#fbfaff',
                  outline: 'none',
                  minHeight: '40px',
                  maxHeight: '96px',
                  overflowY: 'auto'
                }}
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send message"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  border: 'none',
                  background:
                    isLoading || !input.trim()
                      ? '#ddd6fe'
                      : 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
                  color: isLoading || !input.trim() ? '#7c6f93' : '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: isLoading || !input.trim() ? 'not-allowed' : 'pointer',
                  flexShrink: 0,
                  transition: 'transform 0.15s ease, filter 0.15s ease'
                }}
              >
                <Send size={17} />
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '0.4rem',
                fontSize: '0.69rem',
                color: '#7c6f93',
                padding: '0 0.15rem'
              }}
            >
              <span>DISHA AI may be inaccurate. Verify official dates &amp; fees.</span>
              {remainingChars <= 200 && (
                <span style={{ color: remainingChars <= 50 ? '#e11d48' : '#7c3aed', fontWeight: 600 }}>
                  {remainingChars} left
                </span>
              )}
            </div>
          </form>
        </section>
      )}

      {/* Floating Robot Button */}
      <div className="disha-chat-fab-row">
        {!isOpen && (
          <button
            type="button"
            className="disha-chat-tooltip"
            onClick={() => setIsOpen(true)}
          >
            Ask DISHA AI ✨
          </button>
        )}

        <button
          type="button"
          className={`disha-chat-fab${isOpen ? '' : ' disha-chat-fab-idle'}`}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Close DISHA AI Assistant' : 'Open DISHA AI Assistant'}
        >
          {isOpen ? (
            <X size={26} strokeWidth={2.4} />
          ) : (
            <>
              <RobotAvatar size={38} darkBg />
              <span className="disha-chat-status-dot" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default DishaChatbot;
