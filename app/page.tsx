
"use client";

import { useEffect, useRef, useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

const suggestions = [
  "Hôm nay mình cảm thấy không ổn.",
  "Mình đang chịu nhiều áp lực học tập.",
  "Mình cảm thấy không ai hiểu mình.",
  "Mình muốn chia sẻ một chuyện."
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text?: string) {
    const content = (text ?? input).trim();

    if (!content || loading) return;

    const updatedMessages: Message[] = [
      ...messages,
      { role: "user", content }
    ];

    setMessages(updatedMessages);
    setInput("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messages: updatedMessages
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Không thể kết nối.");
      }

      const assistantMessage: Message = {
        role: "assistant",
        content: data.reply
      };

      setMessages((previous) => [
        ...previous,
        assistantMessage
      ]);

      if (voiceEnabled && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();

        const speech = new SpeechSynthesisUtterance(
          assistantMessage.content
        );

        speech.lang = "vi-VN";
        speech.rate = 0.95;

        window.speechSynthesis.speak(speech);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Có lỗi xảy ra. Cậu thử lại nhé."
      );
    } finally {
      setLoading(false);
    }
  }

  function startVoiceInput() {
    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setError("Trình duyệt chưa hỗ trợ nhập bằng giọng nói.");
      return;
    }

    const recognition = new SpeechRecognitionAPI();

    recognition.lang = "vi-VN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
    };

    recognition.onerror = () => {
      setError("Không nhận diện được giọng nói. Cậu thử lại nhé.");
    };

    recognition.start();
  }

  function newConversation() {
    setMessages([]);
    setInput("");
    setError("");

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  return (
    <main className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">♡</div>
          <div>
            <h2>Người Bạn</h2>
            <p>Đồng Hành</p>
          </div>
        </div>

        <button className="new-chat" onClick={newConversation}>
          <span>＋</span> Cuộc trò chuyện mới
        </button>

        <div className="sidebar-note">
          <div className="note-icon">✦</div>
          <h3>Một không gian dành cho cậu</h3>
          <p>
            Cậu có thể chia sẻ suy nghĩ, cảm xúc và những điều
            khó nói. Không cần phải hoàn hảo.
          </p>
        </div>

        <div className="sidebar-bottom">
          <span className="status-dot"></span>
          Luôn sẵn sàng lắng nghe
        </div>
      </aside>

      <section className="main-content">
        <header className="topbar">
          <div className="topbar-title">
            <span className="online-dot"></span>
            <span>Không gian trò chuyện</span>
          </div>

          <button
            className={`voice-toggle ${voiceEnabled ? "active" : ""}`}
            onClick={() => setVoiceEnabled(!voiceEnabled)}
          >
            {voiceEnabled ? "Tắt giọng đọc" : "Bật giọng đọc"}
          </button>
        </header>

        <div className="chat-area">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-symbol">♡</div>

              <p className="eyebrow">CHÀO MỪNG CẬU ĐẾN ĐÂY</p>

              <h1>
                Có điều gì đang
                <br />
                khiến cậu bận lòng?
              </h1>

              <p className="welcome-description">
                Đây là nơi cậu có thể chậm lại, chia sẻ những
                điều đang diễn ra trong lòng và được lắng nghe
                mà không bị phán xét.
              </p>

              <div className="suggestion-grid">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    className="suggestion"
                    onClick={() => sendMessage(suggestion)}
                  >
                    {suggestion}
                    <span>↗</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`message-row ${
                    message.role === "user" ? "user-row" : ""
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="avatar">♡</div>
                  )}

                  <div
                    className={`message ${
                      message.role === "user"
                        ? "user-message"
                        : "assistant-message"
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="message-row">
                  <div className="avatar">♡</div>
                  <div className="message assistant-message typing">
                    Đang lắng nghe...
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="composer-area">
          {error && <p className="error-message">{error}</p>}

          <div className="composer">
            <button
              className="mic-button"
              onClick={startVoiceInput}
              title="Nhập bằng giọng nói"
              aria-label="Nhập bằng giọng nói"
            >
              ◉
            </button>

            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Hãy chia sẻ điều cậu đang nghĩ..."
              disabled={loading}
            />

            <button
              className="send-button"
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              aria-label="Gửi tin nhắn"
            >
              ↑
            </button>
          </div>

          <p className="disclaimer">
            Đây là công cụ hỗ trợ trò chuyện, không thay thế
            sự hỗ trợ trực tiếp từ người lớn đáng tin cậy hoặc
            chuyên gia.
          </p>
        </div>
      </section>
    </main>
  );
}
