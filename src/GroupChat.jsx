import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { chatApi } from '../../services/api';
import { getSocket } from '../../services/socket';

export default function GroupChat({ groupId, groupName, members = [] }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [inputText, setInputText] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [showMembers, setShowMembers] = useState(false);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const socketRef = useRef(null);

  // Scroll to latest message
  const scrollToBottom = useCallback((smooth = true) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({
        behavior: smooth ? 'smooth' : 'auto',
        block: 'end'
      });
    }
  }, []);

  // Fetch initial message history
  const loadMessageHistory = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    setError('');
    try {
      const data = await chatApi.getMessages(groupId);
      // Ensure unique messages by ID
      const uniqueMessages = Array.isArray(data)
        ? data.filter((msg, index, self) => index === self.findIndex(m => m.id === msg.id))
        : [];
      setMessages(uniqueMessages);
    } catch (err) {
      console.error('Failed to load group messages:', err);
      setError(err.message || 'Unable to load chat messages for this group.');
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    loadMessageHistory();
  }, [loadMessageHistory]);

  // Scroll when messages finish loading or update
  useEffect(() => {
    if (!loading && messages.length > 0) {
      scrollToBottom(false);
    }
  }, [loading, messages.length, scrollToBottom]);

  // Socket.IO real-time connection and room management
  useEffect(() => {
    if (!groupId || !user) return;

    const socket = getSocket(user);
    socketRef.current = socket;

    const handleConnect = () => {
      setIsConnected(true);
      socket.emit('join_group', { groupId: Number(groupId), userId: user.id });
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleNewMessage = (newMsg) => {
      if (Number(newMsg.groupId) === Number(groupId)) {
        setMessages((prev) => {
          // Prevent duplicates
          if (prev.some((m) => m.id === newMsg.id)) {
            return prev;
          }
          return [...prev, newMsg];
        });
        setTimeout(() => scrollToBottom(true), 50);
      }
    };

    const handleChatError = (err) => {
      console.error('Socket chat error:', err);
      if (err?.error) {
        setError(err.error);
      }
    };

    if (socket.connected) {
      handleConnect();
    }

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('new_message', handleNewMessage);
    socket.on('chat_error', handleChatError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('new_message', handleNewMessage);
      socket.off('chat_error', handleChatError);
    };
  }, [groupId, user, scrollToBottom]);

  // Send message
  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || sending) return;

    if (trimmed.length > 1000) {
      setError('Message exceeds 1000 character limit.');
      return;
    }

    setSending(true);
    setError('');

    const socket = socketRef.current;
    if (socket && socket.connected) {
      // Send via real-time WebSocket
      socket.emit(
        'send_message',
        {
          groupId: Number(groupId),
          message: trimmed,
          userId: user?.id
        },
        (ack) => {
          setSending(false);
          if (ack && ack.error) {
            setError(ack.error);
          } else if (ack && ack.message) {
            setInputText('');
            // Add message if not already added by broadcast
            setMessages((prev) => {
              if (prev.some((m) => m.id === ack.message.id)) return prev;
              return [...prev, ack.message];
            });
            setTimeout(() => scrollToBottom(true), 50);
          } else {
            setInputText('');
          }
        }
      );
    } else {
      // Fallback to REST API if socket is temporarily disconnected
      try {
        const res = await chatApi.sendMessage(groupId, trimmed);
        setInputText('');
        if (res && res.chatMessage) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === res.chatMessage.id)) return prev;
            return [...prev, res.chatMessage];
          });
          setTimeout(() => scrollToBottom(true), 50);
        }
      } catch (err) {
        setError(err.message || 'Failed to send message.');
      } finally {
        setSending(false);
      }
    }
  };

  // Handle keyboard shortcuts (Enter to send, Shift+Enter for newline)
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatMessageTime = (isoString) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      const now = new Date();
      const isToday =
        date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear();

      const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (isToday) {
        return timeStr;
      }
      return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeStr}`;
    } catch {
      return '';
    }
  };

  return (
    <div className="group-chat-container">
      {/* Chat Top Header */}
      <div className="chat-header">
        <div className="chat-header-left">
          <div className="chat-icon-box">💬</div>
          <div>
            <h3 className="chat-title">{groupName} Chat</h3>
            <div className="chat-status-subtext">
              <span className={`chat-status-indicator ${isConnected ? 'online' : 'offline'}`}></span>
              <span>{isConnected ? 'Real-Time Connected' : 'Connecting to chat...'}</span>
              <span className="chat-divider">•</span>
              <button
                type="button"
                className="chat-members-toggle-btn"
                onClick={() => setShowMembers(prev => !prev)}
                title="View group members"
              >
                👥 {members.length} member{members.length !== 1 ? 's' : ''}
              </button>
            </div>
          </div>
        </div>

        <div className="chat-header-actions">
          <button
            type="button"
            className="btn btn-outline btn-xs"
            onClick={loadMessageHistory}
            title="Refresh messages"
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Optional Expandable Members Ribbon */}
      {showMembers && (
        <div className="chat-members-drawer">
          <span className="members-drawer-title">Group Members:</span>
          <div className="members-drawer-list">
            {members.map((m) => (
              <span key={m.id} className={`member-chip ${m.id === user?.id ? 'member-chip-me' : ''}`}>
                <span className="member-chip-avatar">{m.name.charAt(0).toUpperCase()}</span>
                <span className="member-chip-name">{m.name} {m.id === user?.id ? '(You)' : ''}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="chat-error-banner" role="alert">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
          <button
            type="button"
            className="chat-error-close"
            onClick={() => setError('')}
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {/* Messages Scrollable Area */}
      <div className="chat-messages-area" role="log" aria-live="polite">
        {loading ? (
          <div className="chat-loading-box">
            <span className="spinner-border spinner-border-sm" role="status"></span>
            <p>Loading conversation history...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="chat-empty-state">
            <div className="chat-empty-icon">🍕💬</div>
            <h4>No messages yet</h4>
            <p>Start discussing shared meals, grocery runs, and bill splits with your group members!</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMine = Number(msg.senderId) === Number(user?.id);
            const showSenderHeader =
              !isMine &&
              (index === 0 || Number(messages[index - 1]?.senderId) !== Number(msg.senderId));

            return (
              <div
                key={msg.id || index}
                className={`chat-bubble-wrapper ${isMine ? 'chat-mine' : 'chat-theirs'}`}
              >
                {!isMine && (
                  <div className="chat-avatar" title={msg.senderName}>
                    {(msg.senderName || 'M').charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="chat-bubble-container">
                  {showSenderHeader && (
                    <span className="chat-sender-name">{msg.senderName || 'Group Member'}</span>
                  )}
                  <div className="chat-bubble">
                    <p className="chat-text">{msg.message}</p>
                    <span className="chat-timestamp" title={msg.createdAt}>
                      {formatMessageTime(msg.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Message Input Form */}
      <form className="chat-input-bar" onSubmit={handleSendMessage}>
        <div className="chat-input-wrapper">
          <textarea
            ref={textareaRef}
            className="chat-textarea"
            placeholder={
              isConnected
                ? "Type a message... (Press Enter to send, Shift+Enter for new line)"
                : "Type a message..."
            }
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={1000}
            rows={1}
            disabled={loading}
            aria-label="Type your message"
          />
          {inputText.length > 800 && (
            <span className="chat-char-counter">
              {inputText.length}/1000
            </span>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary chat-send-btn"
          disabled={!inputText.trim() || sending || loading}
          title="Send message"
          aria-label="Send message"
        >
          {sending ? (
            <span className="spinner-border spinner-border-sm" role="status"></span>
          ) : (
            <>
              <span className="send-text">Send</span>
              <span className="send-icon" aria-hidden="true">➤</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
