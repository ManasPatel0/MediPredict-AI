import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { extractApiError } from "../services/api";
import { useLanguage } from "../context/useLanguage";
import { useUserLocation } from "../context/useLocationContext";
import { useToast } from "../context/useToast";
import InAppRoutePanel from "../components/InAppRoutePanel";
import {
  ActivityPulseIcon,
  AlertTriangleIcon,
  BrainSparkIcon,
  CheckCircleIcon,
  HospitalBuildingIcon,
  InfoCircleIcon,
  MapPinIcon,
  MessageBotIcon,
  PhoneIcon,
  SendIcon,
  SparklesIcon,
  StethoscopeIcon,
  TrashIcon,
} from "../components/Icons";

const QUICK_SYMPTOMS_BY_LANG = {
  en: ["Headache", "Sore Throat", "Fever", "Acidity", "Cough", "Fatigue"],
  hi: ["सिरदर्द", "गले में खराश", "बुखार", "एसिडिटी", "खांसी", "थकान"],
  hinglish: ["Sar Dard", "Gale me Kharash", "Bukhar", "Acidity", "Khansi", "Thakan"],
};

const STARTER_PROMPTS_BY_LANG = {
  en: [
    "I have a mild headache and sore throat since morning",
    "I feel acidity and mild stomach discomfort after meals",
    "I have had a mild cough and body ache for 2 days",
    "What do my latest health screening numbers mean?",
  ],
  hi: [
    "मुझे सुबह से हल्का सिरदर्द और गले में खराश है",
    "खाने के बाद हल्की एसिडिटी और पेट में बेचैनी हो रही है",
    "मुझे 2 दिन से हल्की खांसी और शरीर दर्द है",
    "मेरी पिछली स्वास्थ्य जांच की रिपोर्ट का क्या मतलब है?",
  ],
  hinglish: [
    "Mujhe subah se halka sar dard aur gale me kharash hai",
    "Khane ke baad thodi acidity aur pet me jalan ho rahi hai",
    "Mujhe 2 din se halka bukhar aur khansi hai",
    "Meri latest health screening report ka kya matlab hai?",
  ],
};

function Assistant() {
  const [searchParams] = useSearchParams();
  const predictionIdParam = searchParams.get("predictionId");
  const { language, t } = useLanguage();
  const { userLocation, openLocationPrompt } = useUserLocation();
  const { showToast } = useToast();

  const starterPrompts =
    STARTER_PROMPTS_BY_LANG[language] || STARTER_PROMPTS_BY_LANG.en;
  const quickSymptoms =
    QUICK_SYMPTOMS_BY_LANG[language] || QUICK_SYMPTOMS_BY_LANG.en;

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [includeLatestContext, setIncludeLatestContext] = useState(true);
  const [suggestions, setSuggestions] = useState(starterPrompts);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [chatError, setChatError] = useState("");

  const [triageMeta, setTriageMeta] = useState(null);
  const [emergencyBanner, setEmergencyBanner] = useState(false);
  const [rightMode, setRightMode] = useState("overview");

  const [remedyData, setRemedyData] = useState(null);
  const [checkedRemedies, setCheckedRemedies] = useState({});
  const [loadingRemedies, setLoadingRemedies] = useState(false);
  const [remedyError, setRemedyError] = useState("");

  const [hospitalResult, setHospitalResult] = useState(null);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [hospitalError, setHospitalError] = useState("");
  const [selectedHospitalId, setSelectedHospitalId] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (messages.length === 0) {
      setSuggestions(STARTER_PROMPTS_BY_LANG[language] || STARTER_PROMPTS_BY_LANG.en);
    }
  }, [language, messages.length]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    setChatError("");
    try {
      const response = await api.get("/chat/history");
      setMessages(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setChatError(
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

  const loadRouteForHospital = useCallback(async (origin, hospital) => {
    if (!origin || !hospital) return;
    setLoadingRoute(true);
    try {
      const res = await api.get("/hospitals/route", {
        params: {
          from_lat: origin.lat,
          from_lon: origin.lon,
          to_lat: hospital.lat,
          to_lon: hospital.lon,
        },
      });
      setRouteInfo(res.data);
    } catch {
      setRouteInfo(null);
    } finally {
      setLoadingRoute(false);
    }
  }, []);

  const loadHospitalsForUser = useCallback(
    async (specialtyFocus) => {
      if (!userLocation) {
        setRightMode("hospitals");
        return;
      }

      setRightMode("hospitals");
      setLoadingHospitals(true);
      setHospitalError("");
      setRouteInfo(null);

      try {
        const params = {
          lat: userLocation.lat,
          lon: userLocation.lon,
          location: userLocation.label,
          radius_km: 12,
          limit: 12,
        };
        if (specialtyFocus) {
          params.specialty = specialtyFocus;
        }
        const res = await api.get("/hospitals/nearby", { params });
        setHospitalResult(res.data);
        const first = res.data?.hospitals?.[0] || null;
        setSelectedHospitalId(first?.id || null);
        if (first && res.data?.query_center) {
          loadRouteForHospital(res.data.query_center, first);
        }
      } catch (err) {
        setHospitalError(
          extractApiError(
            err,
            "Could not load nearby hospitals from OpenStreetMap."
          )
        );
      } finally {
        setLoadingHospitals(false);
      }
    },
    [userLocation, loadRouteForHospital]
  );

  useEffect(() => {
    if (
      rightMode === "hospitals" &&
      userLocation &&
      !hospitalResult &&
      !loadingHospitals
    ) {
      loadHospitalsForUser(triageMeta?.recommended_specialty);
    }
  }, [
    rightMode,
    userLocation,
    hospitalResult,
    loadingHospitals,
    triageMeta,
    loadHospitalsForUser,
  ]);

  const handleChooseHomeRemedies = async () => {
    const issueSummary =
      triageMeta?.likely_issue ||
      messages.filter((m) => m.role === "user").slice(-1)[0]?.content ||
      "Mild general wellness discomfort";

    setRightMode("remedies");
    setLoadingRemedies(true);
    setRemedyError("");
    setCheckedRemedies({});

    try {
      const res = await api.post("/chat/remedies", {
        issue_summary: issueSummary,
        include_latest_context: includeLatestContext,
        language,
      });
      setRemedyData(res.data);
    } catch (err) {
      setRemedyError(
        extractApiError(
          err,
          "Could not generate home remedies guidance. Consider consulting a doctor."
        )
      );
    } finally {
      setLoadingRemedies(false);
    }
  };

  const handleChooseDoctor = () => {
    setHospitalResult(null);
    loadHospitalsForUser(triageMeta?.recommended_specialty);
  };

  const sendMessage = async (textToSend) => {
    const trimmed = String(textToSend || "").trim();
    if (!trimmed || sending) return;

    setChatError("");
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
        language,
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

      setTriageMeta({
        likely_issue: data.likely_issue,
        severity: data.severity,
        ask_permission: data.ask_permission,
        recommended_specialty: data.recommended_specialty,
      });

      if (data.emergency_flagged || data.severity === "critical") {
        setEmergencyBanner(true);
        setHospitalResult(null);
        loadHospitalsForUser(data.recommended_specialty || "Emergency");
      }

      if (
        Array.isArray(data.suggested_questions) &&
        data.suggested_questions.length > 0
      ) {
        setSuggestions(data.suggested_questions);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
      setInput(trimmed);
      setChatError(
        extractApiError(
          err,
          "The AI Care Assistant could not respond. Please try again."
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
    setClearing(true);
    setChatError("");
    try {
      await api.delete("/chat/history");
      setMessages([]);
      setTriageMeta(null);
      setEmergencyBanner(false);
      setRemedyData(null);
      setCheckedRemedies({});
      setHospitalResult(null);
      setRouteInfo(null);
      setRightMode("overview");
      setSuggestions(starterPrompts);
      showToast("Care conversation cleared.", "info");
    } catch (err) {
      setChatError(extractApiError(err, "Failed to clear chat history."));
    } finally {
      setClearing(false);
    }
  };

  const toggleRemedyDone = (title) => {
    setCheckedRemedies((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const appendSymptomToInput = (symptom) => {
    setInput((prev) => {
      const base = prev.trim();
      if (!base) return symptom;
      if (base.toLowerCase().includes(symptom.toLowerCase())) return prev;
      return `${base}, ${symptom}`;
    });
  };

  const completedRemedyCount = remedyData?.remedies
    ? remedyData.remedies.filter((r) => checkedRemedies[r.title]).length
    : 0;

  const currentStage =
    rightMode !== "overview" ? 3 : messages.length > 0 ? 2 : userLocation ? 2 : 1;

  const selectedHospital =
    hospitalResult?.hospitals?.find((h) => h.id === selectedHospitalId) || null;

  return (
    <div className="assistant-page">
      <section className="page-hero-card compact">
        <div className="page-hero-text">
          <span className="eyebrow">{t("careEyebrow")}</span>
          <h1>{t("careTitle")}</h1>
          <p>{t("careSub")}</p>
        </div>

        <div className="assistant-header-actions">
          <button
            type="button"
            className="secondary-btn small"
            onClick={openLocationPrompt}
          >
            <MapPinIcon size={15} />
            <span>
              {userLocation
                ? userLocation.label.split(",")[0]
                : t("careSetLoc")}
            </span>
          </button>

          <button
            type="button"
            className="secondary-btn small"
            onClick={handleClearChat}
            disabled={messages.length === 0 || clearing}
          >
            <TrashIcon size={15} />
            <span>{clearing ? "..." : t("careClearChat")}</span>
          </button>
        </div>
      </section>

      {emergencyBanner && (
        <div className="emergency-alert-banner" role="alert">
          <AlertTriangleIcon size={20} />
          <div>
            <strong>Urgent Medical Attention Recommended</strong>
            <p>
              Do not rely on home remedies for urgent symptoms — view the nearby
              hospital route on the right or contact emergency services
              immediately.
            </p>
          </div>
        </div>
      )}

      {/* Live 3-Step Care Progress Stepper */}
      <div className="care-progress-stepper" aria-label="Care progress">
        <button
          type="button"
          className={`stepper-node ${userLocation ? "done" : "active"}`}
          onClick={openLocationPrompt}
        >
          <span className="stepper-badge">{userLocation ? "✓" : "1"}</span>
          <span>{t("careYourLocation")}</span>
        </button>
        <span className="stepper-line" />
        <div
          className={`stepper-node ${
            messages.length > 0 ? "done" : currentStage === 2 ? "active" : ""
          }`}
        >
          <span className="stepper-badge">{messages.length > 0 ? "✓" : "2"}</span>
          <span>{t("careTabGuide")}</span>
        </div>
        <span className="stepper-line" />
        <div
          className={`stepper-node ${
            rightMode !== "overview" ? "active" : ""
          }`}
        >
          <span className="stepper-badge">3</span>
          <span>
            {rightMode === "remedies"
              ? t("careTabRemedies")
              : t("careTabDoctors")}
          </span>
        </div>
      </div>

      {/* Two-Pane Layout */}
      <div className="care-split-grid">
        {/* LEFT PANE: CHATBOT */}
        <div className="assistant-shell">
          <div className="assistant-toolbar">
            <label className="context-toggle">
              <input
                type="checkbox"
                checked={includeLatestContext}
                onChange={(e) => setIncludeLatestContext(e.target.checked)}
              />
              <span>
                {predictionIdParam
                  ? `#${predictionIdParam}`
                  : t("careIncludeVitals")}
              </span>
            </label>

            <span className="assistant-safety-tag">
              <InfoCircleIcon size={14} />
              <span>{t("careChatOnlyTag")}</span>
            </span>
          </div>

          <div className="chat-thread" aria-live="polite">
            {loadingHistory ? (
              <div className="chat-empty-state">
                <div className="state-icon pulse">
                  <ActivityPulseIcon size={26} />
                </div>
                <h3>Loading...</h3>
              </div>
            ) : messages.length === 0 ? (
              <div className="chat-empty-state">
                <div className="state-icon">
                  <MessageBotIcon size={26} />
                </div>
                <h2>{t("careEmptyHeading")}</h2>
                <p>{t("careEmptyDesc")}</p>
                <div className="starter-chips">
                  {starterPrompts.map((promptText) => (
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
                            : "MediPredict Assistant"}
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
                  <div className="chat-bubble-row assistant fade-in">
                    <div className="chat-avatar">
                      <BrainSparkIcon size={17} />
                    </div>
                    <div className="chat-bubble typing">
                      <div className="typing-dots" aria-label={t("careSending")}>
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {triageMeta?.ask_permission && triageMeta.severity === "non_critical" && (
            <div className="triage-permission-card fade-in">
              <div className="triage-permission-header">
                <span className="eyebrow">{t("carePermissionEyebrow")}</span>
                {triageMeta.likely_issue && (
                  <p>
                    <strong>{triageMeta.likely_issue}</strong>
                  </p>
                )}
                <small>{t("carePermissionQuestion")}</small>
              </div>

              <div className="triage-choice-buttons">
                <button
                  type="button"
                  className={`triage-choice-btn ${
                    rightMode === "remedies" ? "active" : ""
                  }`}
                  onClick={handleChooseHomeRemedies}
                >
                  <StethoscopeIcon size={17} />
                  <span>{t("careBtnRemedies")}</span>
                </button>

                <button
                  type="button"
                  className={`triage-choice-btn primary ${
                    rightMode === "hospitals" ? "active" : ""
                  }`}
                  onClick={handleChooseDoctor}
                >
                  <HospitalBuildingIcon size={17} />
                  <span>{t("careBtnDoctor")}</span>
                </button>
              </div>
            </div>
          )}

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

          {chatError && (
            <div className="auth-error chat-error" role="alert">
              {chatError}
            </div>
          )}

          <div className="quick-symptom-strip">
            {quickSymptoms.map((sym) => (
              <button
                key={sym}
                type="button"
                className="symptom-tag-btn"
                onClick={() => appendSymptomToInput(sym)}
                disabled={sending}
              >
                + {sym}
              </button>
            ))}
          </div>

          <form className="chat-composer" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder={t("careInputPlaceholder")}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={2000}
              disabled={sending}
              aria-label={t("careInputPlaceholder")}
            />
            <button
              type="submit"
              className="primary-btn"
              disabled={!input.trim() || sending}
            >
              <SendIcon size={16} />
              <span>{sending ? t("careSending") : t("careSend")}</span>
            </button>
          </form>
        </div>

        {/* RIGHT PANE: DEDICATED CARE OUTCOME PANEL */}
        <aside className="care-outcome-panel">
          <div className="care-panel-tabs">
            <button
              type="button"
              className={`care-tab-btn ${
                rightMode === "overview" ? "active" : ""
              }`}
              onClick={() => setRightMode("overview")}
            >
              {t("careTabGuide")}
            </button>
            <button
              type="button"
              className={`care-tab-btn ${
                rightMode === "remedies" ? "active" : ""
              }`}
              onClick={handleChooseHomeRemedies}
              disabled={triageMeta?.severity === "critical"}
            >
              {t("careTabRemedies")}
            </button>
            <button
              type="button"
              className={`care-tab-btn ${
                rightMode === "hospitals" ? "active" : ""
              }`}
              onClick={handleChooseDoctor}
            >
              {t("careTabDoctors")}
            </button>
          </div>

          {rightMode === "overview" && (
            <div className="care-overview-card fade-in">
              <div className="care-location-box">
                <div className="care-loc-icon">
                  <MapPinIcon size={20} />
                </div>
                <div className="care-loc-details">
                  <span className="card-label">{t("careYourLocation")}</span>
                  {userLocation ? (
                    <strong>{userLocation.label}</strong>
                  ) : (
                    <strong>{t("careLocNotSet")}</strong>
                  )}
                </div>
                <button
                  type="button"
                  className="secondary-btn small"
                  onClick={openLocationPrompt}
                >
                  {userLocation ? t("careChange") : t("careSetLoc")}
                </button>
              </div>

              <div className="care-steps-guide">
                <h3>{t("careHowWorks")}</h3>
                <ol>
                  <li>{t("careStep1")}</li>
                  <li>{t("careStep2")}</li>
                  <li>{t("careStep3")}</li>
                </ol>
              </div>

              {triageMeta?.likely_issue && (
                <div className="care-detected-box">
                  <span>{t("carePermissionEyebrow")}</span>
                  <strong>{triageMeta.likely_issue}</strong>
                  <div className="triage-choice-buttons">
                    {triageMeta.severity !== "critical" && (
                      <button
                        type="button"
                        className="secondary-btn small"
                        onClick={handleChooseHomeRemedies}
                      >
                        {t("careBtnRemedies")}
                      </button>
                    )}
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={handleChooseDoctor}
                    >
                      {t("careBtnDoctor")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {rightMode === "remedies" && (
            <div className="care-remedies-panel fade-in">
              {loadingRemedies ? (
                <div className="care-panel-state">
                  <div className="state-icon pulse">
                    <ActivityPulseIcon size={26} />
                  </div>
                  <h3>Loading...</h3>
                </div>
              ) : remedyError ? (
                <div className="care-panel-state">
                  <div className="auth-error">{remedyError}</div>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={handleChooseDoctor}
                  >
                    {t("careBtnDoctor")}
                  </button>
                </div>
              ) : !remedyData ? (
                <div className="care-panel-state">
                  <p>{t("careEmptyDesc")}</p>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={handleChooseHomeRemedies}
                  >
                    {t("careBtnRemedies")}
                  </button>
                </div>
              ) : (
                <div className="remedies-content">
                  <div className="remedy-header-box">
                    <span className="eyebrow">{t("careRemediesHeading")}</span>
                    <h2>{remedyData.condition_summary}</h2>
                    <div className="remedy-progress-row">
                      <span>
                        Self-Care Checklist: {completedRemedyCount} /{" "}
                        {remedyData.remedies.length}
                      </span>
                      <div className="confidence-bar">
                        <div
                          className="confidence-fill"
                          style={{
                            width: `${Math.round(
                              (completedRemedyCount /
                                Math.max(1, remedyData.remedies.length)) *
                                100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="remedy-cards-stack">
                    {remedyData.remedies.map((item, idx) => {
                      const isDone = Boolean(checkedRemedies[item.title]);
                      return (
                        <article
                          className={`remedy-item-card interactive ${
                            isDone ? "done" : ""
                          }`}
                          key={item.title}
                          onClick={() => toggleRemedyDone(item.title)}
                        >
                          <div className="remedy-item-head">
                            <span className="remedy-num">
                              {isDone ? <CheckCircleIcon size={14} /> : idx + 1}
                            </span>
                            <h3>{item.title}</h3>
                            <span className="remedy-check-tag">
                              {isDone ? "Done" : "Mark done"}
                            </span>
                          </div>
                          <p>{item.instructions}</p>
                          {item.why_it_helps && <small>{item.why_it_helps}</small>}
                        </article>
                      );
                    })}
                  </div>

                  {remedyData.precautions?.length > 0 && (
                    <div className="remedy-list-box">
                      <h4>{t("carePrecautions")}</h4>
                      <ul>
                        {remedyData.precautions.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {remedyData.when_to_see_doctor?.length > 0 && (
                    <div className="remedy-list-box warning">
                      <h4>{t("careWhenDoctor")}</h4>
                      <ul>
                        {remedyData.when_to_see_doctor.map((w) => (
                          <li key={w}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="prediction-disclaimer inline">
                    <InfoCircleIcon size={16} />
                    <p>{remedyData.disclaimer}</p>
                  </div>

                  <button
                    type="button"
                    className="primary-btn full-width"
                    onClick={handleChooseDoctor}
                  >
                    <HospitalBuildingIcon size={16} />
                    <span>{t("careSwitchDoctorBtn")}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {rightMode === "hospitals" && (
            <div className="care-hospitals-panel fade-in">
              {!userLocation ? (
                <div className="care-panel-state">
                  <div className="state-icon">
                    <MapPinIcon size={26} />
                  </div>
                  <h3>{t("locTitle")}</h3>
                  <p>{t("locDesc")}</p>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={openLocationPrompt}
                  >
                    <MapPinIcon size={16} />
                    <span>{t("careSetLoc")}</span>
                  </button>
                </div>
              ) : loadingHospitals ? (
                <div className="care-panel-state">
                  <div className="state-icon pulse">
                    <ActivityPulseIcon size={26} />
                  </div>
                  <h3>{t("hospSearching")}</h3>
                  <p>{userLocation.label}</p>
                </div>
              ) : hospitalError ? (
                <div className="care-panel-state">
                  <div className="auth-error">{hospitalError}</div>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() =>
                      loadHospitalsForUser(triageMeta?.recommended_specialty)
                    }
                  >
                    Retry
                  </button>
                </div>
              ) : !hospitalResult ? (
                <div className="care-panel-state">
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={handleChooseDoctor}
                  >
                    {t("hospFindBtn")}
                  </button>
                </div>
              ) : (
                <div className="care-hospitals-content">
                  <div className="care-hospitals-topbar">
                    <div>
                      <strong>
                        {hospitalResult.total_found} {t("navHospitals")}
                      </strong>
                      <span>
                        {hospitalResult.specialty_focus
                          ? `${hospitalResult.specialty_focus} • ${userLocation.label}`
                          : userLocation.label}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="link-inline-btn"
                      onClick={openLocationPrompt}
                    >
                      {t("careChange")}
                    </button>
                  </div>

                  <div className="care-map-box">
                    <InAppRoutePanel
                      center={hospitalResult.query_center}
                      hospitals={hospitalResult.hospitals}
                      selectedHospital={selectedHospital}
                      onSelectHospitalById={(id) => {
                        const found = hospitalResult.hospitals.find(
                          (h) => h.id === id
                        );
                        if (found) {
                          setSelectedHospitalId(found.id);
                          loadRouteForHospital(
                            hospitalResult.query_center,
                            found
                          );
                        }
                      }}
                      routeInfo={routeInfo}
                      loadingRoute={loadingRoute}
                      onRecalculateFromLiveGps={loadRouteForHospital}
                      compact
                    />
                  </div>

                  <div className="care-hospital-list">
                    {hospitalResult.hospitals.map((hospital, idx) => {
                      const isSelected = hospital.id === selectedHospitalId;
                      return (
                        <article
                          key={hospital.id}
                          className={`hospital-card compact ${
                            isSelected ? "selected" : ""
                          }`}
                          onClick={() => {
                            setSelectedHospitalId(hospital.id);
                            loadRouteForHospital(
                              hospitalResult.query_center,
                              hospital
                            );
                          }}
                        >
                          <div className="hospital-card-top">
                            <div className="hospital-rank-title">
                              <span className="hospital-rank-badge">
                                {idx + 1}
                              </span>
                              <div>
                                <h3>{hospital.name}</h3>
                                <span className="hospital-type-meta">
                                  {hospital.facility_type} &bull;{" "}
                                  {hospital.distance_km} km {t("hospAway")}
                                </span>
                              </div>
                            </div>
                            {hospital.emergency?.toLowerCase() === "yes" && (
                              <span className="vital-chip danger">
                                Emergency
                              </span>
                            )}
                          </div>

                          {hospital.address && (
                            <p className="hospital-address">
                              <MapPinIcon size={13} />
                              <span>{hospital.address}</span>
                            </p>
                          )}

                          <div
                            className="hospital-card-actions"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {hospital.phone && (
                              <a
                                href={`tel:${hospital.phone}`}
                                className="hospital-action-link"
                              >
                                <PhoneIcon size={12} />
                                <span>{hospital.phone}</span>
                              </a>
                            )}
                            <button
                              type="button"
                              className="hospital-action-link primary"
                              onClick={() => {
                                setSelectedHospitalId(hospital.id);
                                loadRouteForHospital(
                                  hospitalResult.query_center,
                                  hospital
                                );
                              }}
                            >
                              <span>{t("hospStartNav")}</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default Assistant;
