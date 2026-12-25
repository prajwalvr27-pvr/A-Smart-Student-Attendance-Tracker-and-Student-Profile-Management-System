import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  X,
  Send,
  Minimize2,
  Maximize2,
  Bot,
  RotateCcw
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';

// Safe inline markdown renderer (bold **text** and inline `code`, zero dangerouslySetInnerHTML)
function renderInlineMarkdown(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx} className="font-bold text-white">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="px-1 py-0.5 rounded bg-[#050814] text-[#00F0FF] font-mono text-[11px]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderMarkdownMessage(text) {
  const lines = String(text || '').split('\n');
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (/^#{1,3}\s+/.test(trimmed)) {
          return (
            <div key={i} className="font-bold text-[#00F0FF] pt-1">
              {renderInlineMarkdown(trimmed.replace(/^#{1,3}\s+/, ''))}
            </div>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={i} className="flex items-start gap-1.5 pl-1">
              <span className="text-[#00FF9D] mt-0.5">•</span>
              <span className="flex-1">{renderInlineMarkdown(trimmed.replace(/^[-*•]\s+/, ''))}</span>
            </div>
          );
        }
        return <div key={i}>{renderInlineMarkdown(line)}</div>;
      })}
    </div>
  );
}

export const AIBotWidget = () => {
  const { currentStudent, currentTeacher, role } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [aiStatus, setAiStatus] = useState({ configured: false, primaryModel: 'gemini-helium' });
  const [interactionId, setInteractionId] = useState(null);

  const userName = role === 'student'
    ? (currentStudent?.name ? currentStudent.name.split(' ')[0] : 'Student')
    : role === 'admin'
      ? 'Admin'
      : (currentTeacher?.name ? currentTeacher.name : 'Faculty');

  const createWelcomeMessage = () => ({
    id: Date.now(),
    sender: 'bot',
    text: `Hello ${userName}! I am your live **Google Gemini Chatbot** (${aiStatus.primaryModel || 'gemini-helium'}). I have real-time access to ISE department data, attendance, and coursework. Ask me anything or tap a quick action below!`,
    modelUsed: aiStatus.configured ? aiStatus.primaryModel : undefined,
    time: 'Just now'
  });

  const [messages, setMessages] = useState([createWelcomeMessage()]);
  const [inputText, setInputText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const chatBottomRef = useRef(null);

  // Check real Gemini API status on mount
  useEffect(() => {
    api.getAiStatus()
      .then(res => {
        if (res?.data) {
          setAiStatus(res.data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleNewChat = () => {
    setInteractionId(null);
    setMessages([createWelcomeMessage()]);
  };

  // Role-adaptive quick prompts
  const quickPrompts = role === 'teacher' || role === 'admin'
    ? [
        '📊 Summarize current ISE cohort status',
        '📋 Which students have attendance shortage or low marks?',
        '⚡ AI Auto-Mail All Low CIE/Assignment & <75% Shortage Students',
        'Give me a teaching plan for BCS501 Software Engineering'
      ]
    : [
        'Check my current live attendance status',
        'Create a 7-day study plan for 5th Sem ISE',
        '🎯 How can I target a 9.0 SGPA under VTU?',
        '📧 Email My Full Marks & Attendance Report to Gmail',
        'Explain DFA vs NFA in Theory of Computation (BCS503)'
      ];

  const handleSendMessage = async (textToSend) => {
    const query = textToSend || inputText;
    if (!query || !query.trim() || isThinking) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: query.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsThinking(true);

    try {
      const res = await api.chatWithAi({
        message: query.trim(),
        previousInteractionId: interactionId,
        role: role || 'student',
        userName: role === 'student' ? currentStudent?.name : (role === 'admin' ? 'Admin@123' : currentTeacher?.name),
        identifier: role === 'student' ? currentStudent?.usn : (role === 'admin' ? 'Admin@123' : currentTeacher?.id),
        email: role === 'student' ? currentStudent?.email : currentTeacher?.email,
        context: {
          role,
          studentName: currentStudent?.name,
          overallAttendance: currentStudent?.totalClasses > 0 ? currentStudent.overallAttendance : 0,
          sgpa: currentStudent?.sgpa ?? 0,
          department: 'ISE',
          semester: 5
        }
      });

      const data = res?.data || {};
      if (data.interactionId) {
        setInteractionId(data.interactionId);
      }

      setMessages(prev => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text: data.reply || 'I processed your request.',
          category: data.category,
          modelUsed: data.modelUsed,
          isLiveGemini: Boolean(data.isLiveGemini),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch (err) {
      const replyText = `Unable to reach the Gemini AI backend right now (${err?.message || 'connection error'}). Please retry in a moment.`;
      setMessages(prev => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text: replyText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="relative group p-4 rounded-2xl bg-[#0B1026] border border-[#00F0FF]/50 text-[#00F0FF] shadow-neon-cyan hover:shadow-neon-cyan-lg hover:scale-105 transition-all duration-300 flex items-center gap-3"
        >
          <div className="relative">
            <Sparkles className="w-6 h-6 animate-pulse" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#00FF9D] animate-ping" />
          </div>
          <div className="text-left hidden sm:block">
            <div className="text-xs font-black tracking-tight text-white flex items-center gap-1.5 font-mono">
              <span>GEMINI AI CHAT</span>
              <span className="text-[10px] px-1 rounded bg-[#00FF9D]/20 text-[#00FF9D]">
                {aiStatus.configured ? 'LIVE' : 'AI'}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 font-normal">
              Powered by {aiStatus.primaryModel || 'gemini-helium'}
            </div>
          </div>
        </button>
      )}

      {/* Dockable Chat Window */}
      {isOpen && (
        <div className={`w-[92vw] sm:w-[410px] rounded-3xl bg-[#0B1026]/95 backdrop-blur-2xl border border-[#00F0FF]/40 shadow-2xl flex flex-col transition-all overflow-hidden ${
          isMinimized ? 'h-16' : 'h-[540px]'
        }`}>
          
          {/* Header */}
          <div className="px-4 py-3 bg-[#111836] border-b border-[#1A234A] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/40 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-black text-white font-mono flex items-center gap-1.5">
                  GEMINI CHATBOT
                  <span className={`w-2 h-2 rounded-full ${aiStatus.configured ? 'bg-[#00FF9D] animate-ping' : 'bg-[#FFB800]'}`} />
                </h4>
                <p className="text-[10px] text-slate-400">
                  {aiStatus.configured ? `Live • ${aiStatus.primaryModel} + DB Context` : 'Checking Gemini connection...'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleNewChat}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#00FF9D] hover:bg-[#050814]"
                title="New Chat (Reset Context)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#050814]"
                title={isMinimized ? 'Expand' : 'Minimize'}
              >
                {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#FF0055] hover:bg-[#FF0055]/10"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Chat Body (Hidden when Minimized) */}
          {!isMinimized && (
            <>
              {/* Message History */}
              <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs">
                {messages.map(msg => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] p-3 rounded-2xl leading-relaxed ${
                        msg.sender === 'user'
                          ? 'bg-[#00F0FF] text-[#050814] font-semibold rounded-br-xs shadow-neon-cyan'
                          : 'bg-[#111836] text-slate-200 border border-[#1A234A] rounded-bl-xs'
                      }`}
                    >
                      {msg.sender === 'user' ? (
                        <div className="whitespace-pre-line">{msg.text}</div>
                      ) : (
                        renderMarkdownMessage(msg.text)
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 px-1 text-[9px] text-slate-500 font-mono">
                      <span>{msg.time}</span>
                      {msg.modelUsed && (
                        <span className={`px-1.5 py-0.2 rounded ${
                          msg.isLiveGemini
                            ? 'bg-[#00FF9D]/15 text-[#00FF9D]'
                            : 'bg-[#1A234A] text-slate-400'
                        }`}>
                          {msg.modelUsed}
                        </span>
                      )}
                    </div>
                  </div>
                ))}

                {isThinking && (
                  <div className="flex items-center gap-2 p-3 rounded-2xl bg-[#111836] border border-[#1A234A] text-xs text-slate-400 w-fit">
                    <span className="w-2 h-2 rounded-full bg-[#00F0FF] animate-bounce" />
                    <span className="w-2 h-2 rounded-full bg-[#B026FF] animate-bounce delay-100" />
                    <span className="w-2 h-2 rounded-full bg-[#00FF9D] animate-bounce delay-200" />
                    <span>Gemini is thinking...</span>
                  </div>
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Quick Prompt Pills Strip */}
              <div className="px-3 py-2 border-t border-[#1A234A] bg-[#050814]/60 overflow-x-auto flex items-center gap-1.5 no-scrollbar">
                {quickPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    disabled={isThinking}
                    onClick={() => handleSendMessage(prompt)}
                    className="whitespace-nowrap px-2.5 py-1 rounded-full bg-[#111836] hover:bg-[#1a234a] border border-[#1A234A] hover:border-[#00F0FF]/40 text-[10px] text-slate-300 hover:text-white transition-colors disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              {/* Input Footer */}
              <div className="p-3 bg-[#111836] border-t border-[#1A234A] flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Ask Gemini anything..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSendMessage(); }}
                  disabled={isThinking}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#050814] border border-[#1A234A] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF] disabled:opacity-60"
                />
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!inputText.trim() || isThinking}
                  className="p-2 rounded-xl bg-[#00F0FF] text-[#050814] hover:bg-[#3af4ff] shadow-neon-cyan disabled:opacity-40 transition-all"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

        </div>
      )}

    </div>
  );
};
