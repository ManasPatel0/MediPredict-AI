function formatSpokenDistance(distanceMeters, language) {
  const m = Math.round(Number(distanceMeters || 0));
  if (m <= 0) return "";

  if (m >= 1000) {
    const km = (m / 1000).toFixed(1).replace(/\.0$/, "");
    if (language === "hi") return `${km} किलोमीटर`;
    if (language === "hinglish") return `${km} kilometer`;
    return `${km} kilometers`;
  }

  if (language === "hi") return `${m} मीटर`;
  if (language === "hinglish") return `${m} meter`;
  return `${m} meters`;
}

function translateModifier(modifier, language) {
  const mod = String(modifier || "").replaceAll("_", " ").trim().toLowerCase();
  const mapHi = {
    left: "बाएं मुड़ें",
    "slight left": "हल्का बाएं मुड़ें",
    "sharp left": "तेज़ बाएं मुड़ें",
    right: "दाएं मुड़ें",
    "slight right": "हल्का दाएं मुड़ें",
    "sharp right": "तेज़ दाएं मुड़ें",
    straight: "सीधे आगे बढ़ें",
    uturn: "यू-टर्न लें",
  };
  const mapHinglish = {
    left: "left turn lein",
    "slight left": "halka left lein",
    "sharp left": "sharp left lein",
    right: "right turn lein",
    "slight right": "halka right lein",
    "sharp right": "sharp right lein",
    straight: "seedhe aage badhein",
    uturn: "U-turn lein",
  };
  const mapEn = {
    left: "turn left",
    "slight left": "take a slight left",
    "sharp left": "take a sharp left",
    right: "turn right",
    "slight right": "take a slight right",
    "sharp right": "take a sharp right",
    straight: "continue straight",
    uturn: "make a U-turn",
  };

  if (language === "hi") return mapHi[mod] || "आगे बढ़ें";
  if (language === "hinglish") return mapHinglish[mod] || "aage badhein";
  return mapEn[mod] || "continue";
}

export function formatSpokenNavigationStep(step, language = "en") {
  if (!step) return "";
  const mType = String(step.maneuver_type || "").toLowerCase();
  const road = step.street_name ? String(step.street_name).trim() : "";
  const distText = formatSpokenDistance(step.distance_m, language);
  const action = translateModifier(step.modifier, language);

  if (mType === "arrive") {
    if (language === "hi") return "आप चुने गए अस्पताल पहुंच गए हैं।";
    if (language === "hinglish") return "Aap selected hospital pahunch gaye hain.";
    return "You have arrived at your selected hospital.";
  }

  if (mType === "depart") {
    if (language === "hi") {
      return `${road ? `${road} पर ` : ""}${action}${distText ? `, ${distText} तक चलें` : ""}।`;
    }
    if (language === "hinglish") {
      return `${road ? `${road} par ` : ""}${action}${distText ? `, ${distText} aage badhein` : ""}.`;
    }
    return `${action.charAt(0).toUpperCase()}${action.slice(1)}${road ? ` onto ${road}` : ""}${distText ? ` for ${distText}` : ""}.`;
  }

  if (mType === "roundabout" || mType === "rotary") {
    if (language === "hi") {
      return `${distText ? `${distText} के लिए ` : ""}गोलचक्कर से आगे निकलें${road ? ` ${road} पर` : ""}।`;
    }
    if (language === "hinglish") {
      return `${distText ? `${distText} ke baad ` : ""}roundabout se niklein${road ? ` ${road} par` : ""}.`;
    }
    return `${distText ? `In ${distText}, ` : ""}enter the roundabout${road ? ` toward ${road}` : ""}.`;
  }

  if (language === "hi") {
    return `${distText ? `${distText} बाद, ` : ""}${action}${road ? ` ${road} पर` : ""}।`;
  }
  if (language === "hinglish") {
    return `${distText ? `${distText} ke baad, ` : ""}${action}${road ? ` ${road} par` : ""}.`;
  }
  return `${distText ? `In ${distText}, ` : ""}${action}${road ? ` onto ${road}` : ""}.`;
}

export function speakNavigationText(text, language = "en") {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    !text
  ) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices?.() || [];

    if (language === "hi") {
      utterance.lang = "hi-IN";
      const hiVoice = voices.find((v) =>
        v.lang?.toLowerCase().startsWith("hi")
      );
      if (hiVoice) utterance.voice = hiVoice;
    } else if (language === "hinglish") {
      const inVoice = voices.find((v) =>
        ["en-in", "hi-in"].includes(v.lang?.toLowerCase())
      );
      utterance.lang = inVoice?.lang || "en-IN";
      if (inVoice) utterance.voice = inVoice;
    } else {
      utterance.lang = "en-US";
    }

    utterance.rate = 0.98;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopNavigationSpeech() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser speech errors
    }
  }
}
