import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Badge, Button, Card, Form, InputGroup, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { aiService } from '../../services/aiService';
import { extractErrorMessage } from '../../services/api';

const INITIAL_GREETING = {
  role: 'assistant',
  content:
    'Namaste! I am DarshanSaathi. Type or click the microphone to speak — ask about temples, prices, helpline (9014760662), or say "Open Kashi Vishwanath temple" and I will navigate for you!',
};

const DarshanChatbot = () => {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_GREETING]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  const SpeechRecognitionAPI =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const supportsSpeechInput = Boolean(SpeechRecognitionAPI);
  const supportsSpeechOutput = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, sending, interimTranscript]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort?.();
      if (supportsSpeechOutput) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supportsSpeechOutput]);

  const speakText = useCallback(
    (text) => {
      if (!supportsSpeechOutput || !text) return;
      try {
        window.speechSynthesis.cancel();
        const cleanText = text.replace(/[*_`#]/g, '').replace(/\n+/g, '. ');
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = 'en-IN';
        utterance.rate = 1.02;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [supportsSpeechOutput]
  );

  const stopSpeaking = () => {
    if (supportsSpeechOutput) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const executeAiAction = useCallback(
    (action) => {
      if (!action) return;
      if (action.type === 'navigate' && action.path) {
        setTimeout(() => {
          navigate(action.path);
          showToast(`DarshanSaathi: ${action.label || 'Navigated'}`, 'info');
        }, 650);
      } else if (action.type === 'scroll') {
        const top = action.direction === 'top' ? 0 : window.scrollY + 550;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    },
    [navigate, showToast]
  );

  const sendMessage = useCallback(
    async (textToSend, fromVoice = false) => {
      const trimmed = (textToSend ?? input).trim();
      if (!trimmed || sending) return;

      const historyForApi = messages
        .filter((_, idx) => idx > 0)
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content }));

      const userMsg = { role: 'user', content: trimmed };
      setMessages((prev) => [...prev, userMsg]);
      if (textToSend === undefined) setInput('');
      setSending(true);

      try {
        const data = await aiService.chat(trimmed, historyForApi);
        const botMsg = {
          role: 'assistant',
          content: data.reply,
          action: data.action || null,
          model: data.model,
        };
        setMessages((prev) => [...prev, botMsg]);

        if (voiceOutputEnabled || fromVoice) {
          speakText(data.reply);
        }
        if (data.action) {
          executeAiAction(data.action);
        }
      } catch (err) {
        const errMsg = `Sorry, I ran into an issue: ${extractErrorMessage(
          err,
          'Could not reach AI assistant.'
        )}`;
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: errMsg, isError: true },
        ]);
      } finally {
        setSending(false);
      }
    },
    [input, sending, messages, voiceOutputEnabled, speakText, executeAiAction]
  );

  const toggleVoiceInput = () => {
    if (!supportsSpeechInput) {
      showToast('Voice input is supported in Chrome, Edge, or Safari.', 'warning');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setInterimTranscript('');
      return;
    }

    stopSpeaking();
    const recognition = new SpeechRecognitionAPI();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    let finalSpoken = '';

    recognition.onstart = () => {
      setIsListening(true);
      setInterimTranscript('');
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalSpoken += `${chunk} `;
        } else {
          interim += chunk;
        }
      }
      setInterimTranscript((finalSpoken + interim).trim());
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      setInterimTranscript('');
      if (event.error !== 'aborted') {
        showToast('Could not hear voice clearly. Please check mic permissions.', 'warning');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      const spoken = finalSpoken.trim();
      setInterimTranscript('');
      if (spoken) {
        sendMessage(spoken, true);
      }
    };

    recognition.start();
  };

  const quickPrompts =
    isAuthenticated && user?.role === 'devotee'
      ? [
          'Open Kashi Vishwanath temple',
          'Summarize my bookings',
          'Open my bookings',
          'What is your helpline?',
        ]
      : isAuthenticated && user?.role === 'organizer'
      ? [
          'Open organizer dashboard',
          'How does convenience fee work?',
          'What is your helpline?',
        ]
      : [
          'Open Kashi Vishwanath temple',
          'Search temples in Gujarat',
          'Compare Normal vs VIP Darshan',
          'What is your helpline?',
        ];

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  const handleReset = () => {
    stopSpeaking();
    setMessages([INITIAL_GREETING]);
    setInput('');
  };

  return (
    <div className="de-chatbot-root">
      {isOpen && (
        <Card className="de-chatbot-window shadow-lg border-0 overflow-hidden mb-3 de-fade-up">
          <div className="de-chatbot-header px-3 py-2 d-flex align-items-center justify-content-between text-white">
            <div className="d-flex align-items-center gap-2">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-circle"
                style={{ width: 32, height: 32, backgroundColor: '#f57c00' }}
              >
                <i className="bi bi-stars" />
              </span>
              <div>
                <div className="fw-bold small d-flex align-items-center gap-2">
                  <span>DarshanSaathi AI</span>
                  <Badge bg="warning" text="dark" style={{ fontSize: '0.62rem' }}>
                    Voice + Actions
                  </Badge>
                </div>
                <div style={{ fontSize: '0.72rem', opacity: 0.85 }}>
                  Speak or type to explore &amp; navigate
                </div>
              </div>
            </div>
            <div className="d-flex align-items-center gap-1">
              {supportsSpeechOutput && (
                <Button
                  size="sm"
                  variant="link"
                  className="text-light p-1"
                  onClick={() => {
                    if (isSpeaking) stopSpeaking();
                    setVoiceOutputEnabled((prev) => !prev);
                  }}
                  title={voiceOutputEnabled ? 'Mute AI voice replies' : 'Enable AI voice replies'}
                >
                  <i
                    className={`bi ${
                      voiceOutputEnabled ? 'bi-volume-up-fill text-warning' : 'bi-volume-mute'
                    }`}
                  />
                </Button>
              )}
              <Button
                size="sm"
                variant="link"
                className="text-light p-1"
                onClick={handleReset}
                title="Reset conversation"
              >
                <i className="bi bi-arrow-clockwise" />
              </Button>
              <Button
                size="sm"
                variant="link"
                className="text-light p-1"
                onClick={() => setIsOpen(false)}
                aria-label="Close chatbot"
              >
                <i className="bi bi-x-lg" />
              </Button>
            </div>
          </div>

          <div className="de-chatbot-messages p-3 flex-grow-1 overflow-auto">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`d-flex flex-column mb-2 ${
                  msg.role === 'user' ? 'align-items-end' : 'align-items-start'
                }`}
              >
                <div
                  className={`de-chat-bubble px-3 py-2 small ${
                    msg.role === 'user'
                      ? 'de-chat-user'
                      : msg.isError
                      ? 'bg-danger-subtle text-danger border border-danger-subtle'
                      : 'de-chat-bot'
                  }`}
                  style={{ whiteSpace: 'pre-wrap' }}
                >
                  {msg.content}

                  {msg.action?.type === 'navigate' && (
                    <div className="mt-2 pt-2 border-top border-warning-subtle">
                      <Button
                        size="sm"
                        className="btn-saffron py-1 px-2"
                        style={{ fontSize: '0.75rem' }}
                        onClick={() => navigate(msg.action.path)}
                      >
                        <i className="bi bi-box-arrow-up-right me-1" />
                        {msg.action.label || 'Open Page'}
                      </Button>
                    </div>
                  )}
                </div>

                {msg.role === 'assistant' && !msg.isError && supportsSpeechOutput && idx > 0 && (
                  <button
                    type="button"
                    onClick={() => (isSpeaking ? stopSpeaking() : speakText(msg.content))}
                    className="btn btn-link btn-sm text-muted p-0 mt-1 text-decoration-none"
                    style={{ fontSize: '0.7rem' }}
                  >
                    <i className={`bi ${isSpeaking ? 'bi-stop-circle' : 'bi-volume-up'} me-1`} />
                    {isSpeaking ? 'Stop voice' : 'Listen'}
                  </button>
                )}
              </div>
            ))}

            {isListening && (
              <div className="de-listening-banner p-2 rounded-3 mb-2 small d-flex align-items-center gap-2">
                <span className="de-mic-wave" />
                <span>
                  {interimTranscript
                    ? `"${interimTranscript}"`
                    : 'Listening... speak a temple name or command'}
                </span>
              </div>
            )}

            {sending && (
              <div className="d-flex justify-content-start mb-2">
                <div className="de-chat-bubble de-chat-bot px-3 py-2 small text-muted">
                  <Spinner animation="grow" size="sm" className="me-2 text-warning" />
                  Thinking...
                </div>
              </div>
            )}

            {messages.length <= 2 && !sending && (
              <div className="mt-2 pt-2 border-top border-warning-subtle">
                <div className="text-muted mb-1" style={{ fontSize: '0.72rem' }}>
                  Try asking or speaking:
                </div>
                <div className="d-flex flex-wrap gap-1">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="btn btn-sm badge-saffron rounded-pill px-2 py-1"
                      style={{ fontSize: '0.74rem' }}
                      onClick={() => sendMessage(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <Form onSubmit={handleSubmit} className="p-2 bg-white border-top">
            <InputGroup size="sm">
              <Button
                type="button"
                variant={isListening ? 'danger' : 'outline-secondary'}
                onClick={toggleVoiceInput}
                title={isListening ? 'Stop listening' : 'Speak to DarshanSaathi'}
                className={isListening ? 'de-mic-active' : ''}
              >
                <i className={`bi ${isListening ? 'bi-mic-mute-fill' : 'bi-mic-fill'}`} />
              </Button>
              <Form.Control
                type="text"
                placeholder={isListening ? 'Listening...' : 'Speak or type command...'}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
                maxLength={1000}
              />
              <Button
                type="submit"
                className="btn-saffron px-3"
                disabled={sending || !input.trim()}
              >
                <i className="bi bi-send-fill" />
              </Button>
            </InputGroup>
          </Form>
        </Card>
      )}

      <Button
        onClick={() => setIsOpen((prev) => !prev)}
        className="btn-saffron de-chatbot-fab rounded-pill px-3 py-2 shadow-lg d-flex align-items-center gap-2 ms-auto"
        aria-label="Toggle DarshanSaathi AI Chatbot"
      >
        <i className={`bi ${isOpen ? 'bi-chat-dots-fill' : 'bi-mic-fill'} fs-5`} />
        <span className="fw-semibold">
          {isOpen ? 'Hide AI Help' : 'Voice & AI Assistant'}
        </span>
      </Button>
    </div>
  );
};

export default DarshanChatbot;
