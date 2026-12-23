import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  InputGroup,
  ListGroup,
  Row,
} from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { createSocketConnection } from '../services/socket';
import { messageService } from '../services/messageService';
import { templeService } from '../services/templeService';
import { extractErrorMessage } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

const STATIC_ROOMS = [
  { id: 'general', label: 'Pilgrim Community Lounge', icon: 'bi-people-fill' },
  { id: 'support', label: 'Live Helpline Support Desk', icon: 'bi-headset' },
];

const roleBadgeColor = {
  admin: 'danger',
  organizer: 'warning',
  devotee: 'success',
  guest: 'secondary',
};

const LiveChatPage = () => {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [activeRoom, setActiveRoom] = useState('general');
  const [temples, setTemples] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [error, setError] = useState('');

  const [guestName, setGuestName] = useState(() => {
    return localStorage.getItem('darshanease_chat_guest') || 'Pilgrim Guest';
  });
  const [text, setText] = useState('');
  const [connected, setConnected] = useState(false);
  const [restSyncActive, setRestSyncActive] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [roomCount, setRoomCount] = useState(1);
  const [typingUser, setTypingUser] = useState('');

  const socketRef = useRef(null);
  const feedEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Load temple rooms list once
  useEffect(() => {
    const loadTemples = async () => {
      try {
        const data = await templeService.getTemples();
        setTemples((data.temples || []).slice(0, 8));
      } catch {
        setTemples([]);
      }
    };
    loadTemples();
  }, []);

  // Initialize Socket.IO connection
  useEffect(() => {
    const socket = createSocketConnection();
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      setRestSyncActive(false);
      socket.emit('join_room', activeRoom);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('connect_error', () => {
      setConnected(false);
      setRestSyncActive(true);
    });

    socket.on('online_count', (payload) => {
      if (typeof payload?.count === 'number') setOnlineCount(payload.count);
    });

    socket.on('room_presence', (payload) => {
      if (payload?.room === activeRoom && typeof payload?.count === 'number') {
        setRoomCount(payload.count);
      }
    });

    socket.on('receive_message', (msg) => {
      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    });

    socket.on('user_typing', (payload) => {
      if (payload?.senderName) setTypingUser(payload.senderName);
    });

    socket.on('user_stop_typing', () => {
      setTypingUser('');
    });

    return () => {
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?._id]);

  // Fetch room history and switch Socket.IO room whenever activeRoom changes
  useEffect(() => {
    let mounted = true;
    const switchRoom = async () => {
      setLoadingMessages(true);
      setError('');
      setTypingUser('');
      try {
        const data = await messageService.getMessages(activeRoom, 60);
        if (mounted) {
          setMessages(data.messages || []);
        }
      } catch (err) {
        if (mounted) setError(extractErrorMessage(err));
      } finally {
        if (mounted) setLoadingMessages(false);
      }

      if (socketRef.current?.connected) {
        socketRef.current.emit('join_room', activeRoom);
      }
    };
    switchRoom();

    return () => {
      mounted = false;
    };
  }, [activeRoom]);

  // Poll REST messages smoothly when Socket.IO WebSocket is unavailable (e.g. serverless host)
  useEffect(() => {
    if (connected) return undefined;
    const pollId = setInterval(async () => {
      try {
        const data = await messageService.getMessages(activeRoom, 60);
        const incoming = data.messages || [];
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m._id));
          const merged = [...prev];
          let changed = false;
          for (const msg of incoming) {
            if (!existingIds.has(msg._id)) {
              merged.push(msg);
              changed = true;
            }
          }
          return changed ? merged : prev;
        });
        setRestSyncActive(true);
      } catch {
        // Silent retry on next poll tick
      }
    }, 4000);

    return () => clearInterval(pollId);
  }, [activeRoom, connected]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  const handleGuestNameChange = (val) => {
    setGuestName(val);
    localStorage.setItem('darshanease_chat_guest', val);
  };

  const handleTextChange = (val) => {
    setText(val);
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('typing', {
      room: activeRoom,
      senderName: user?.name || guestName || 'Pilgrim Guest',
    });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current?.emit('stop_typing', { room: activeRoom });
    }, 1200);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    const senderLabel = user?.name || guestName.trim() || 'Pilgrim Guest';
    setText('');

    if (socketRef.current?.connected) {
      socketRef.current.emit('stop_typing', { room: activeRoom });
      socketRef.current.emit(
        'send_message',
        { room: activeRoom, text: trimmed, senderName: senderLabel },
        (ack) => {
          if (ack && !ack.ok) {
            showToast(ack.message || 'Failed to deliver message', 'danger');
          }
        }
      );
    } else {
      // Graceful REST fallback if socket reconnecting
      try {
        const res = await messageService.postMessage({
          room: activeRoom,
          text: trimmed,
          senderName: senderLabel,
        });
        setMessages((prev) =>
          prev.some((m) => m._id === res.message._id) ? prev : [...prev, res.message]
        );
      } catch (err) {
        showToast(extractErrorMessage(err), 'danger');
      }
    }
  };

  const allRooms = [
    ...STATIC_ROOMS,
    ...temples.map((t) => ({
      id: `temple:${t._id}`,
      label: t.name,
      icon: 'bi-bank2',
    })),
  ];

  const currentRoomLabel =
    allRooms.find((r) => r.id === activeRoom)?.label || 'Live Pilgrim Chat';

  return (
    <>
      <section className="de-page-header py-4">
        <Container className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2">
          <div>
            <h1 className="font-display fw-bold mb-1">
              <i className="bi bi-broadcast me-2 text-warning" />
              Real-Time Pilgrim Live Chat
            </h1>
            <p className="mb-0 opacity-90">
              Connect live via Socket.IO with fellow devotees, temple organizers, and support staff.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2">
            <Badge
              bg={connected ? 'success' : restSyncActive ? 'info' : 'secondary'}
              className="px-3 py-2"
            >
              <i className="bi bi-circle-fill me-1" style={{ fontSize: '0.6rem' }} />
              {connected ? 'Live Socket Connected' : restSyncActive ? 'Live REST Sync' : 'Connecting...'}
            </Badge>
            <Badge bg="warning" text="dark" className="px-3 py-2">
              {onlineCount} Online
            </Badge>
          </div>
        </Container>
      </section>

      <Container className="py-4 py-md-5">
        <Row className="g-4">
          {/* Rooms Sidebar */}
          <Col lg={4}>
            <Card className="de-card p-3">
              <h6 className="font-display fw-bold mb-3 px-2">Live Chat Channels</h6>
              <ListGroup variant="flush" className="mb-3" style={{ maxHeight: 420, overflowY: 'auto' }}>
                {allRooms.map((rm) => (
                  <ListGroup.Item
                    key={rm.id}
                    action
                    active={activeRoom === rm.id}
                    onClick={() => setActiveRoom(rm.id)}
                    className="rounded-3 mb-1 border-0 d-flex align-items-center gap-2"
                    style={
                      activeRoom === rm.id
                        ? { backgroundColor: '#6b1d1d', borderColor: '#6b1d1d' }
                        : {}
                    }
                  >
                    <i className={`bi ${rm.icon}`} />
                    <span className="small fw-semibold text-truncate">{rm.label}</span>
                  </ListGroup.Item>
                ))}
              </ListGroup>

              {!isAuthenticated && (
                <div className="de-summary-box p-3">
                  <Form.Group controlId="chatGuestName">
                    <Form.Label className="small fw-semibold mb-1">
                      Your Chat Display Name
                    </Form.Label>
                    <Form.Control
                      size="sm"
                      type="text"
                      value={guestName}
                      maxLength={40}
                      onChange={(e) => handleGuestNameChange(e.target.value)}
                    />
                  </Form.Group>
                </div>
              )}

              <div className="mt-3 small text-muted px-2">
                <i className="bi bi-telephone-fill text-warning me-1" /> Helpline:{' '}
                <a href="tel:+919014760662" className="text-dark fw-semibold text-decoration-none">
                  9014760662
                </a>
              </div>
            </Card>
          </Col>

          {/* Live Chat Panel */}
          <Col lg={8}>
            <Card className="de-card overflow-hidden d-flex flex-column" style={{ height: 560 }}>
              <div className="bg-light px-4 py-3 border-bottom d-flex justify-content-between align-items-center">
                <div>
                  <h5 className="font-display fw-bold mb-0">{currentRoomLabel}</h5>
                  <div className="small text-muted">
                    {roomCount} active in this channel • Messages update instantly
                  </div>
                </div>
              </div>

              <div className="flex-grow-1 p-3 p-md-4 overflow-auto" style={{ backgroundColor: '#fffbf2' }}>
                {error && <Alert variant="danger">{error}</Alert>}
                {loadingMessages ? (
                  <LoadingSpinner message="Loading live channel history..." />
                ) : messages.length === 0 ? (
                  <div className="text-center text-muted py-5">
                    <i className="bi bi-chat-square-dots fs-1 d-block mb-2" />
                    <p className="mb-0">No messages in this channel yet. Start the conversation!</p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isOwn =
                      (user?._id && msg.sender === user._id) ||
                      (!user && msg.senderRole === 'guest' && msg.senderName === guestName);

                    return (
                      <div
                        key={msg._id}
                        className={`d-flex flex-column mb-3 ${
                          isOwn ? 'align-items-end' : 'align-items-start'
                        }`}
                      >
                        <div className="d-flex align-items-center gap-2 mb-1">
                          <span className="small fw-bold text-dark">{msg.senderName}</span>
                          <Badge
                            bg={roleBadgeColor[msg.senderRole] || 'secondary'}
                            className="text-uppercase"
                            style={{ fontSize: '0.62rem' }}
                          >
                            {msg.senderRole}
                          </Badge>
                          <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                            {new Date(msg.createdAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        <div
                          className={`de-chat-bubble px-3 py-2 small ${
                            isOwn ? 'de-chat-user' : 'de-chat-bot'
                          }`}
                          style={{ whiteSpace: 'pre-wrap' }}
                        >
                          {msg.text}
                        </div>
                      </div>
                    );
                  })
                )}

                {typingUser && (
                  <div className="small text-muted fst-italic">
                    {typingUser} is typing...
                  </div>
                )}
                <div ref={feedEndRef} />
              </div>

              <Form onSubmit={handleSendMessage} className="p-3 bg-white border-top">
                <InputGroup>
                  <Form.Control
                    type="text"
                    placeholder={`Message ${currentRoomLabel}...`}
                    value={text}
                    onChange={(e) => handleTextChange(e.target.value)}
                    maxLength={1000}
                  />
                  <Button type="submit" className="btn-saffron px-4" disabled={!text.trim()}>
                    Send <i className="bi bi-send-fill ms-1" />
                  </Button>
                </InputGroup>
              </Form>
            </Card>
          </Col>
        </Row>
      </Container>
    </>
  );
};

export default LiveChatPage;
