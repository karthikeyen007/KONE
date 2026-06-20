import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, Zap } from 'lucide-react';
import { API_BASE } from '../context/ElevatorContext';
import { useElevators } from '../context/ElevatorContext';

const SUGGESTIONS = [
  "Which elevators need immediate attention?",
  "What is the overall fleet health status?",
  "Which buildings have the most at-risk elevators?",
  "Explain the failure risk factors for critical elevators",
  "What maintenance should be scheduled this week?",
];

const WELCOME = {
  id: 0,
  role: 'bot',
  text: `👋 Hello! I'm **ElevateIQ Copilot**, your AI maintenance assistant for the KONE Chennai fleet.

I have real-time access to data from all 100 elevators. I can help you:
- 🔍 Identify which elevators need attention
- 📊 Analyze failure risk patterns  
- 🔧 Recommend maintenance actions
- 📈 Explain health score trends

Try asking me a question about the fleet!`
};

function MessageBubble({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`message ${isUser ? 'user' : 'bot'}`}>
      <div className="message-avatar">
        {isUser ? <User size={16} color="var(--accent-light)" /> : <Bot size={16} color="white" />}
      </div>
      <div className="message-bubble" style={{ whiteSpace: 'pre-wrap' }}>
        {msg.loading ? (
          <div className="typing-indicator">
            <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
          </div>
        ) : msg.text}
      </div>
    </div>
  );
}

export default function Copilot() {
  const { summary } = useElevators();
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    const question = text || input.trim();
    if (!question || loading) return;

    setInput('');
    setMessages(prev => [...prev, { id: Date.now(), role: 'user', text: question }]);

    // Add typing indicator
    const loadingId = Date.now() + 1;
    setMessages(prev => [...prev, { id: loadingId, role: 'bot', loading: true }]);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/copilot/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: question })
      });
      const data = await res.json();

      setMessages(prev => prev.map(m =>
        m.id === loadingId ? { ...m, loading: false, text: data.reply || 'No response.' } : m
      ));
    } catch (err) {
      setMessages(prev => prev.map(m =>
        m.id === loadingId ? { ...m, loading: false, text: '⚠️ Connection error. Make sure the backend is running on port 5000.' } : m
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Bot size={24} color="var(--accent)" /> Maintenance Copilot
        </h1>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
          AI-powered assistant with real-time access to all {summary.total || 100} elevators · {summary.critical || 0} critical
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20, alignItems: 'start' }}>
        {/* Chat window */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">
              <Sparkles size={16} color="var(--accent)" /> AI Conversation
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--healthy)' }}>
              <div className="live-dot" />
              Live fleet data
            </div>
          </div>
          <div className="copilot-chat">
            <div className="chat-messages">
              {messages.map(msg => <MessageBubble key={msg.id} msg={msg} />)}
              <div ref={bottomRef} />
            </div>
            <div className="chat-input-area">
              <input
                className="chat-input"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about elevator health, risks, maintenance..."
                disabled={loading}
              />
              <button className="chat-send-btn" onClick={() => sendMessage()} disabled={loading || !input.trim()}>
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Sidebar: suggestions + stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <span className="card-title"><Zap size={15} /> Quick Questions</span>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {SUGGESTIONS.map((s, i) => (
                <button key={i} onClick={() => sendMessage(s)} style={{
                  background: 'var(--bg-surface)', border: '1px solid var(--border)',
                  borderRadius: 8, padding: '8px 12px', color: 'var(--text-secondary)',
                  fontSize: 12, textAlign: 'left', cursor: 'pointer', lineHeight: 1.4,
                  transition: 'all 0.2s', fontFamily: 'Inter, sans-serif'
                }}
                  onMouseEnter={e => { e.target.style.borderColor = 'var(--border-glow)'; e.target.style.color = 'var(--text-primary)'; }}
                  onMouseLeave={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.color = 'var(--text-secondary)'; }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">📡 Fleet Snapshot</span>
            </div>
            <div className="card-body">
              {[
                ['Total', summary.total || 100, 'var(--accent-light)'],
                ['Healthy', summary.healthy || 0, 'var(--healthy)'],
                ['Warning', summary.warning || 0, 'var(--warning)'],
                ['Critical', summary.critical || 0, 'var(--critical)'],
              ].map(([label, val, color]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</span>
                  <strong style={{ color, fontSize: 14 }}>{val}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
