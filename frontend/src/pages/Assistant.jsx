import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { extractApiError } from "../services/api";
import { useUserLocation } from "../context/useLocationContext";
import HospitalMap from "../components/HospitalMap";
import {
  ActivityPulseIcon,
  AlertTriangleIcon,
  BrainSparkIcon,
  CheckCircleIcon,
  CompassIcon,
  ExternalLinkIcon,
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

const STARTER_PROMPTS = [
  "I have a mild headache and sore throat since morning",
  "Mujhe 2 din se halka bukhar aur khansi hai",
  "I feel acidity and mild stomach discomfort after meals",
  "What do my latest health screening numbers mean?",
];

function Assistant() {
  const [searchParams] = useSearchParams();
  const predictionIdParam = searchParams.get("predictionId");
  const { userLocation, openLocationPrompt } = useUserLocation();

  // Left Pane: Chatbot State
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [includeLatestContext, setIncludeLatestContext] = useState(true);
  const [suggestions, setSuggestions] = useState(STARTER_PROMPTS);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [chatError, setChatError] = useState("");

  // Triage Choice State
  const [triageMeta, setTriageMeta] = useState(null);
  const [emergencyBanner, setEmergencyBanner] = useState(false);

  // Right Pane: Dedicated Guided Action Mode ("overview" | "remedies" | "hospitals")
  const [rightMode, setRightMode] = useState("overview");

  // Remedies State
  const [remedyData, setRemedyData] = useState(null);
  const [loadingRemedies, setLoadingRemedies] = useState(false);
  const [remedyError, setRemedyError] = useState("");

  // Nearby Hospitals & Map Route State
  const [hospitalResult, setHospitalResult] = useState(null);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [hospitalError, setHospitalError] = useState("");
  const [selectedHospitalId, setSelectedHospitalId] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(false);

  const messagesEndRef = useRef(null);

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

  const loadRouteForHospital = useCallback(async (center, hospital) => {
    if (!center || !hospital) return;
    setLoadingRoute(true);
    try {
      const res = await api.get("/hospitals/route", {
        params: {
          from_lat: center.lat,
          from_lon: center.lon,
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

  // If user just set location while waiting in Hospitals panel, load hospitals automatically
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

    try {
      const res = await api.post("/chat/remedies", {
        issue_summary: issueSummary,
        include_latest_context: includeLatestContext,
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
    if (!window.confirm("Clear your saved AI care conversation history?")) {
      return;
    }
    setClearing(true);
    setChatError("");
    try {
      await api.delete("/chat/history");
      setMessages([]);
      setTriageMeta(null);
      setEmergencyBanner(false);
      setRemedyData(null);
      setHospitalResult(null);
      setRouteInfo(null);
      setRightMode("overview");
      setSuggestions(STARTER_PROMPTS);
    } catch (err) {
      setChatError(extractApiError(err, "Failed to clear chat history."));
    } finally {
      setClearing(false);
    }
  };

  const selectedHospital =
    hospitalResult?.hospitals?.find((h) => h.id === selectedHospitalId) || null;

  return (
    <div className="assistant-page">
      {/* Header */}
      <section className="page-hero-card compact">
        <div className="page-hero-text">
          <span className="eyebrow">GUIDED CARE WORKSPACE</span>
          <h1>AI Symptom Care Assistant</h1>
          <p>
            Talk to our assistant on the left about any health problem. Based on
            your choice, view safe home remedies or nearby doctors and map
            routes on the right.
          </p>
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
                : "Set Current Location"}
            </span>
          </button>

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
            <strong>Urgent Medical Attention Recommended</strong>
            <p>
              Your symptoms may need immediate professional medical evaluation.
              Do not rely on home remedies—use the nearby hospital locator on
              the right or call local emergency services immediately.
            </p>
          </div>
        </div>
      )}

      {/* Two-Pane Layout: Chatbot Left, Remedies / Doctor Hospitals & Map Right */}
      <div className="care-split-grid">
        {/* LEFT PANE: CHATBOT (Conversation Only) */}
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
                  ? `Using screening #${predictionIdParam}`
                  : "Include latest health vitals"}
              </span>
            </label>

            <span className="assistant-safety-tag">
              <InfoCircleIcon size={14} />
              <span>Chat only — not a diagnosis</span>
            </span>
          </div>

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
                <h2>Tell me what problem you are facing</h2>
                <p>
                  Describe your symptoms in English, Hindi, or Hinglish. I will
                  explain possible causes and ask whether you prefer a doctor or
                  home remedies.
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
                  <div className="chat-bubble-row assistant">
                    <div className="chat-avatar">
                      <BrainSparkIcon size={17} />
                    </div>
                    <div className="chat-bubble typing">
                      <span>Understanding your symptoms...</span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Permission / Next-Step Decision Strip */}
          {triageMeta?.ask_permission && triageMeta.severity === "non_critical" && (
            <div className="triage-permission-card fade-in">
              <div className="triage-permission-header">
                <span className="eyebrow">NEXT STEP PERMISSION</span>
                {triageMeta.likely_issue && (
                  <p>
                    Possible area: <strong>{triageMeta.likely_issue}</strong>{" "}
                    <em>(non-critical screening — not a confirmed diagnosis)</em>
                  </p>
                )}
                <small>
                  Would you like to consult a Doctor or try safe Home Remedies?
                </small>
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
                  <span>Try Home Remedies</span>
                </button>

                <button
                  type="button"
                  className={`triage-choice-btn primary ${
                    rightMode === "hospitals" ? "active" : ""
                  }`}
                  onClick={handleChooseDoctor}
                >
                  <HospitalBuildingIcon size={17} />
                  <span>Consult Doctor &amp; Map</span>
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

          <form className="chat-composer" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Write your health problem or symptoms here..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={2000}
              disabled={sending}
              aria-label="Message AI Care Assistant"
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

        {/* RIGHT PANE: DEDICATED CARE OUTCOME PANEL (Outside Chatbot) */}
        <aside className="care-outcome-panel">
          {/* Panel Mode Switcher */}
          <div className="care-panel-tabs">
            <button
              type="button"
              className={`care-tab-btn ${
                rightMode === "overview" ? "active" : ""
              }`}
              onClick={() => setRightMode("overview")}
            >
              Care Guide
            </button>
            <button
              type="button"
              className={`care-tab-btn ${
                rightMode === "remedies" ? "active" : ""
              }`}
              onClick={handleChooseHomeRemedies}
              disabled={triageMeta?.severity === "critical"}
            >
              Home Remedies
            </button>
            <button
              type="button"
              className={`care-tab-btn ${
                rightMode === "hospitals" ? "active" : ""
              }`}
              onClick={handleChooseDoctor}
            >
              Doctors &amp; Map
            </button>
          </div>

          {rightMode === "overview" && (
            <div className="care-overview-card fade-in">
              <div className="care-location-box">
                <div className="care-loc-icon">
                  <MapPinIcon size={20} />
                </div>
                <div className="care-loc-details">
                  <span className="card-label">YOUR CURRENT LOCATION</span>
                  {userLocation ? (
                    <strong>{userLocation.label}</strong>
                  ) : (
                    <strong>Location not set yet</strong>
                  )}
                </div>
                <button
                  type="button"
                  className="secondary-btn small"
                  onClick={openLocationPrompt}
                >
                  {userLocation ? "Change" : "Set Location"}
                </button>
              </div>

              <div className="care-steps-guide">
                <h3>How Guided Care Works</h3>
                <ol>
                  <li>
                    <strong>Describe your problem</strong> in the chatbot on the
                    left.
                  </li>
                  <li>
                    <strong>Review possible insights</strong> and whether the
                    issue looks mild or urgent.
                  </li>
                  <li>
                    <strong>Choose your path:</strong> get structured{" "}
                    <em>Home Remedies</em> here (for mild symptoms) or browse{" "}
                    <em>Nearby Hospitals &amp; Map Routes</em> using your
                    current location.
                  </li>
                </ol>
              </div>

              {triageMeta?.likely_issue && (
                <div className="care-detected-box">
                  <span>Latest Triage Summary</span>
                  <strong>{triageMeta.likely_issue}</strong>
                  <div className="triage-choice-buttons">
                    {triageMeta.severity !== "critical" && (
                      <button
                        type="button"
                        className="secondary-btn small"
                        onClick={handleChooseHomeRemedies}
                      >
                        View Home Remedies
                      </button>
                    )}
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={handleChooseDoctor}
                    >
                      Find Nearby Doctors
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
                  <h3>Preparing Home Remedy Guidance...</h3>
                  <p>Building safe, non-prescription self-care instructions.</p>
                </div>
              ) : remedyError ? (
                <div className="care-panel-state">
                  <div className="auth-error">{remedyError}</div>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={handleChooseDoctor}
                  >
                    Find Nearby Hospitals Instead
                  </button>
                </div>
              ) : !remedyData ? (
                <div className="care-panel-state">
                  <p>
                    Share your mild symptoms with the chatbot first, or click
                    below to load general wellness guidance.
                  </p>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={handleChooseHomeRemedies}
                  >
                    Generate Home Care Guide
                  </button>
                </div>
              ) : (
                <div className="remedies-content">
                  <div className="remedy-header-box">
                    <span className="eyebrow">HOME REMEDIES &amp; SELF-CARE</span>
                    <h2>{remedyData.condition_summary}</h2>
                  </div>

                  <div className="remedy-cards-stack">
                    {remedyData.remedies.map((item, idx) => (
                      <article className="remedy-item-card" key={item.title}>
                        <div className="remedy-item-head">
                          <span className="remedy-num">{idx + 1}</span>
                          <h3>{item.title}</h3>
                        </div>
                        <p>{item.instructions}</p>
                        {item.why_it_helps && (
                          <small>Why it helps: {item.why_it_helps}</small>
                        )}
                      </article>
                    ))}
                  </div>

                  {remedyData.precautions?.length > 0 && (
                    <div className="remedy-list-box">
                      <h4>Precautions (What to Avoid)</h4>
                      <ul>
                        {remedyData.precautions.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {remedyData.when_to_see_doctor?.length > 0 && (
                    <div className="remedy-list-box warning">
                      <h4>When to Visit a Doctor Immediately</h4>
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
                    <span>Consult a Doctor &amp; Show Nearby Hospitals</span>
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
                  <h3>Current Location Required</h3>
                  <p>
                    Please share your current GPS location or city so we can
                    find real hospitals near you and draw the route on the map.
                  </p>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={openLocationPrompt}
                  >
                    <MapPinIcon size={16} />
                    <span>Set My Current Location</span>
                  </button>
                </div>
              ) : loadingHospitals ? (
                <div className="care-panel-state">
                  <div className="state-icon pulse">
                    <ActivityPulseIcon size={26} />
                  </div>
                  <h3>Finding Nearby Hospitals...</h3>
                  <p>
                    Searching OpenStreetMap hospitals near{" "}
                    <strong>{userLocation.label}</strong>
                  </p>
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
                    Retry Hospital Lookup
                  </button>
                </div>
              ) : !hospitalResult ? (
                <div className="care-panel-state">
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={handleChooseDoctor}
                  >
                    Load Nearby Hospitals
                  </button>
                </div>
              ) : (
                <div className="care-hospitals-content">
                  <div className="care-hospitals-topbar">
                    <div>
                      <strong>
                        {hospitalResult.total_found} hospitals near you
                      </strong>
                      <span>
                        {hospitalResult.specialty_focus
                          ? `Focus: ${hospitalResult.specialty_focus}`
                          : userLocation.label}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="link-inline-btn"
                      onClick={openLocationPrompt}
                    >
                      Change Location
                    </button>
                  </div>

                  {/* Interactive Route Map */}
                  <div className="care-map-box">
                    <HospitalMap
                      center={hospitalResult.query_center}
                      hospitals={hospitalResult.hospitals}
                      selectedHospitalId={selectedHospitalId}
                      onSelectHospital={(id) => {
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
                      routeCoords={routeInfo?.coordinates || []}
                    />

                    {selectedHospital && (
                      <div className="route-summary-strip">
                        <div>
                          <strong>
                            <CheckCircleIcon size={14} />{" "}
                            {selectedHospital.name}
                          </strong>
                          <span>
                            {loadingRoute
                              ? "Calculating street route..."
                              : routeInfo
                              ? `${routeInfo.distance_km} km${
                                  routeInfo.duration_minutes
                                    ? ` • ~${Math.round(
                                        routeInfo.duration_minutes
                                      )} min drive`
                                    : ""
                                }`
                              : `${selectedHospital.distance_km} km away`}
                          </span>
                        </div>
                        <a
                          href={
                            routeInfo?.external_directions_url ||
                            selectedHospital.directions_url
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hospital-action-link primary"
                        >
                          <CompassIcon size={13} />
                          <span>Map Directions</span>
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Selectable Hospital Cards */}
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
                                  {hospital.distance_km} km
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
                            {hospital.website && (
                              <a
                                href={
                                  hospital.website.startsWith("http")
                                    ? hospital.website
                                    : `https://${hospital.website}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hospital-action-link"
                              >
                                <ExternalLinkIcon size={12} />
                                <span>Website</span>
                              </a>
                            )}
                            <a
                              href={hospital.directions_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hospital-action-link primary"
                            >
                              <CompassIcon size={12} />
                              <span>View Route</span>
                            </a>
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
