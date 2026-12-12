import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { extractApiError } from "../services/api";
import {
  ActivityPulseIcon,
  AlertTriangleIcon,
  BrainSparkIcon,
  InfoCircleIcon,
  MessageBotIcon,
  SendIcon,
  SparklesIcon,
  TrashIcon,
} from "../components/Icons";

const STARTER_PROMPTS = [
  "What do normal fasting glucose and blood pressure numbers look like?",
  "Explain how BMI affects cardiometabolic health in plain language.",
  "What questions should I ask my doctor based on my latest screening?",
  "What everyday lifestyle habits support healthy blood sugar levels?",
];

function Assistant() {
  const [searchParams] = useSearchParams();
  const predictionIdParam = searchParams.get("predictionId");

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [includeLatestContext, setIncludeLatestContext] = useState(true);
  const [suggestions, setSuggestions] = useState(STARTER_PROMPTS);
  const [emergencyBanner, setEmergencyBanner] = useState(false);

  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    setError("");
    try {
      const response = await api.get("/chat/history");
      setMessages(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(
        extractApiError(err, "Unable to load AI assistant conversation history.")
      );
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending]);

  const sendMessage = async (textToSend) => {
    const trimmed = String(textToSend || "").trim();
    if (!trimmed || sending) return;

    setError("");
    setSending(true);
    setInput("");

    const optimisticUserMsg = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const body = {
        message: trimmed,
        include_latest_context: includeLatestContext,
      };
      if (predictionIdParam && Number.isInteger(Number(predictionIdParam))) {
        body.prediction_id = Number(predictionIdParam);
      }

      const response = await api.post("/chat", body);
      const data = response.data;

      setMessages((prev) => {
        const withoutTemp = prev.filter((m) => m.id !== optimisticUserMsg.id);
        return [
          ...withoutTemp,
          {
            id: data.user_message_id,
            role: "user",
            content: trimmed,
            created_at: data.created_at,
          },
          {
            id: data.assistant_message_id,
            role: "assistant",
            content: data.reply,
            model_used: data.model_used,
            created_at: data.created_at,
          },
        ];
      });

      if (data.emergency_flagged) {
        setEmergencyBanner(true);
      }
      if (Array.isArray(data.suggested_questions) && data.suggested_questions.length > 0) {
        setSuggestions(data.suggested_questions);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
      setInput(trimmed);
      setError(
        extractApiError(
          err,
          "The AI Healthcare Assistant could not respond. Please try again."
        )
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleClearChat = async () => {
    if (messages.length === 0 || clearing) return;
    if (!window.confirm("Clear your saved AI healthcare chat history?")) {
      return;
    }
    setClearing(true);
    setError("");
    try {
      await api.delete("/chat/history");
      setMessages([]);
      setEmergencyBanner(false);
      setSuggestions(STARTER_PROMPTS);
    } catch (err) {
      setError(extractApiError(err, "Failed to clear chat history."));
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="assistant-page">
      <section className="page-hero-card compact">
        <div className="page-hero-text">
          <span className="eyebrow">CONVERSATIONAL GUIDANCE</span>
          <h1>AI Healthcare Assistant</h1>
          <p>
            Ask plain-language questions about health metrics, preventive
            habits, or prepare thoughtful questions for your physician.
          </p>
        </div>

        <div className="assistant-header-actions">
          <Link to="/hospitals" className="secondary-btn small">
            Find Nearby Hospitals
          </Link>
          <button
            type="button"
            className="secondary-btn small"
            onClick={handleClearChat}
            disabled={messages.length === 0 || clearing}
          >
            <TrashIcon size={15} />
            <span>{clearing ? "Clearing..." : "Clear Chat"}</span>
          </button>
        </div>
      </section>

      {emergencyBanner && (
        <div className="emergency-alert-banner" role="alert">
          <AlertTriangleIcon size={20} />
          <div>
            <strong>Urgent Medical Attention Notice</strong>
            <p>
              If you or someone nearby has chest pain, difficulty breathing,
              sudden numbness or confusion, severe bleeding, or an emergency,
              call your local emergency number or visit the nearest emergency
              department immediately.
            </p>
          </div>
        </div>
      )}

      <div className="assistant-shell">
        {/* Controls Bar */}
        <div className="assistant-toolbar">
          <label className="context-toggle">
            <input
              type="checkbox"
              checked={includeLatestContext}
              onChange={(e) => setIncludeLatestContext(e.target.checked)}
            />
            <span>
              {predictionIdParam
                ? `Use screening record #${predictionIdParam} context`
                : "Include my latest screening metrics as context"}
            </span>
          </label>

          <span className="assistant-safety-tag">
            <InfoCircleIcon size={14} />
            <span>Informational only — not a medical diagnosis</span>
          </span>
        </div>

        {/* Messages Area */}
        <div className="chat-thread" aria-live="polite">
          {loadingHistory ? (
            <div className="chat-empty-state">
              <div className="state-icon pulse">
                <ActivityPulseIcon size={26} />
              </div>
              <h3>Loading conversation...</h3>
            </div>
          ) : messages.length === 0 ? (
            <div className="chat-empty-state">
              <div className="state-icon">
                <MessageBotIcon size={26} />
              </div>
              <h2>How can I help you understand your health today?</h2>
              <p>
                Ask about BMI, fasting blood glucose, systolic blood pressure, or
                choose a topic below to start.
              </p>
              <div className="starter-chips">
                {STARTER_PROMPTS.map((promptText) => (
                  <button
                    key={promptText}
                    type="button"
                    className="starter-chip"
                    onClick={() => sendMessage(promptText)}
                    disabled={sending}
                  >
                    <SparklesIcon size={14} />
                    <span>{promptText}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="chat-messages-list">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`chat-bubble-row ${
                    msg.role === "user" ? "user" : "assistant"
                  }`}
                >
                  <div className="chat-avatar">
                    {msg.role === "user" ? (
                      "You"
                    ) : (
                      <BrainSparkIcon size={17} />
                    )}
                  </div>
                  <div className="chat-bubble">
                    <div className="chat-bubble-meta">
                      <strong>
                        {msg.role === "user"
                          ? "You"
                          : "MediPredict AI Assistant"}
                      </strong>
                      {msg.created_at && (
                        <span>
                          {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      )}
                    </div>
                    <p className="chat-bubble-text">{msg.content}</p>
                  </div>
                </div>
              ))}

              {sending && (
                <div className="chat-bubble-row assistant">
                  <div className="chat-avatar">
                    <BrainSparkIcon size={17} />
                  </div>
                  <div className="chat-bubble typing">
                    <span>Thinking carefully about your question...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Suggested Follow-ups */}
        {messages.length > 0 && suggestions.length > 0 && !sending && (
          <div className="chat-suggestions-bar">
            {suggestions.map((q) => (
              <button
                key={q}
                type="button"
                className="suggestion-pill"
                onClick={() => sendMessage(q)}
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="auth-error chat-error" role="alert">
            {error}
          </div>
        )}

        {/* Input Form */}
        <form className="chat-composer" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Ask about glucose ranges, blood pressure, or preparing for a doctor visit..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={2000}
            disabled={sending}
            aria-label="Message AI Healthcare Assistant"
          />
          <button
            type="submit"
            className="primary-btn"
            disabled={!input.trim() || sending}
          >
            <SendIcon size={16} />
            <span>{sending ? "Sending..." : "Send"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export default Assistant;
