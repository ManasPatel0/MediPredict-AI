export const LANGUAGE_OPTIONS = [
  { code: "en", label: "English", short: "EN" },
  { code: "hi", label: "हिंदी", short: "हिंदी" },
  { code: "hinglish", label: "Hinglish", short: "Hinglish" },
];

export const translations = {
  en: {
    // Navbar & Footer
    navHome: "Home",
    navCareAssistant: "Care Assistant",
    navDashboard: "Dashboard",
    navPredict: "AI Predict",
    navHistory: "History",
    navHospitals: "Hospitals",
    navLogin: "Login",
    navGetStarted: "Get Started",
    navSetLocation: "Set Location",
    navLogout: "Logout",
    langChooseLabel: "Language:",
    footerTagline:
      "AI-assisted healthcare predictive analytics for wellness insights, metric tracking, and clinical decision awareness.",
    footerPlatform: "Platform",
    footerDisclaimerTitle: "Medical Disclaimer",
    footerDisclaimerBody:
      "MediPredict AI provides informational risk screening insights and is not a confirmed medical diagnosis or substitute for care from a licensed healthcare professional.",

    // Home
    homeBadge: "AI-Assisted Clinical Wellness Screening",
    homeTitleStart: "Intelligent Health Insights,",
    homeTitleAccent: "Built for Clarity",
    homeSubtitle:
      "MediPredict AI analyzes key health indicators — age, BMI, blood glucose, and systolic blood pressure — and guides you with symptom triage, home remedies, and in-app hospital route navigation.",
    homeStartBtn: "Get Started Free",
    homeSignInBtn: "Sign In to Account",
    homeCareBtn: "Open Care Assistant",
    homeDashboardBtn: "Open Dashboard",
    homeTrust1: "JWT & Argon2 Protected",
    homeTrust2: "5 Core Clinical Metrics",
    homeTrust3: "Doctor-First Disclaimers",
    homePreviewEyebrow: "SAMPLE WORKFLOW PREVIEW",
    homePreviewTitle: "Patient Vitals Assessment",
    homePreviewReady: "AI Ready",
    homePreviewOutputTitle: "Guided Care & Screening",
    homePreviewOutputDesc:
      "Symptom chat triage, dedicated home remedies, and in-app OpenStreetMap hospital route navigation.",
    homeHowEyebrow: "HOW IT WORKS",
    homeHowTitle: "Three Steps to Informed Health Tracking",
    homeHowSub:
      "Designed for clarity, speed, and responsible healthcare awareness.",
    homeStep1Title: "Share Location & Symptoms",
    homeStep1Desc:
      "After login, set your current location and talk with our Care Assistant in your preferred language.",
    homeStep2Title: "Choose Your Care Path",
    homeStep2Desc:
      "For mild issues, view dedicated home remedies; for doctor care, see nearby hospitals.",
    homeStep3Title: "Navigate In-App",
    homeStep3Desc:
      "Select any hospital to view exact distance, travel time, and turn-by-turn directions directly on the map.",
    homeCapEyebrow: "PLATFORM CAPABILITIES",
    homeCapTitle: "Why Choose MediPredict AI?",
    homeCapSub:
      "Built on modern web security, transparent AI guidance, and human-centered clinical UX.",
    homeCap1Title: "AI Health Screening",
    homeCap1Desc:
      "Evaluates vital health indicators using generative medical AI to highlight potential wellness risks quickly.",
    homeCap2Title: "Clear Explanations",
    homeCap2Desc:
      "Every insight includes plain-language reasoning and preventive lifestyle steps without overwhelming medical jargon.",
    homeCap3Title: "Prediction History",
    homeCap3Desc:
      "Review past assessments, filter records, and inspect how your BMI, glucose, and blood pressure evolve over time.",
    homeCap4Title: "AI Care Assistant",
    homeCap4Desc:
      "Talk about symptoms in English, Hindi, or Hinglish, then choose safe home remedies or doctor consultation.",
    homeCap5Title: "In-App Hospital Map",
    homeCap5Desc:
      "Locate real nearby hospitals powered by OpenStreetMap and view turn-by-turn route guidance inside the app.",
    homeCap6Title: "Protected Health Account",
    homeCap6Desc:
      "Your profile and screening records are guarded by Argon2 password hashing and authenticated JWT access controls.",
    homeNoticeTitle: "Important Medical Notice",
    homeNoticeBody:
      "MediPredict AI is an informational predictive analytics tool. Generated insights are not confirmed medical diagnoses and must never replace evaluation or treatment from a qualified physician.",

    // Auth
    loginTitle: "Welcome Back",
    loginSub: "Sign in to access your MediPredict AI health workspace",
    emailLabel: "Email Address",
    passwordLabel: "Password",
    signInBtn: "Sign In",
    signingInBtn: "Signing in...",
    noAccountText: "Don't have an account?",
    createFreeAccountLink: "Create a free account",
    signupTitle: "Create Account",
    signupSub: "Join MediPredict AI to track your predictive health insights",
    fullNameLabel: "Full Name",
    confirmPasswordLabel: "Confirm Password",
    createAccountBtn: "Create Account",
    creatingAccountBtn: "Creating Account...",
    haveAccountText: "Already have an account?",
    signInHereLink: "Sign in here",

    // Location Modal
    locEyebrow: "PERSONALIZED CARE SETUP",
    locTitle: "Share Your Current Location",
    locDesc:
      "Please share your current location so we can find real nearby doctors, hospitals, and show in-app map directions whenever you need care.",
    locGpsBtn: "Use My Current Location (GPS)",
    locDetecting: "Detecting Location...",
    locOrCity: "or enter your city / area",
    locPlaceholder: "e.g. Ahmedabad, Mumbai, Delhi...",
    locSave: "Save",
    locPrivacy: "Used only for nearby OpenStreetMap hospital lookup.",
    locSkip: "Skip for now",

    // Dashboard
    dashEyebrow: "PATIENT ANALYTICS WORKSPACE",
    dashWelcome: "Welcome back",
    dashSub:
      "Review your recent AI health screenings, saved location, and launch Care Assistant or health predictions anytime.",
    dashNewPred: "New Prediction",
    dashTotalScreenings: "Total Screenings",
    dashLatestScreening: "Latest Screening",
    dashLatestVitals: "Latest Vitals",
    dashAccountSecurity: "Account Security",
    dashProtected: "Protected",
    dashRecentActivity: "RECENT ACTIVITY",
    dashLatestTitle: "Latest Health Predictions",
    dashViewAll: "View All",
    dashQuickActions: "QUICK ACTIONS",
    dashHealthTools: "Health Tools",
    dashAccount: "ACCOUNT",
    dashProfile: "Your Profile",
    dashSavedLocation: "Saved Location",

    // Predict & History
    predEyebrow: "AI HEALTH SCREENING",
    predTitle: "AI Health Prediction",
    predSub:
      "Enter your clinical health metrics below to receive an AI-generated screening insight, plain-language explanation, and wellness recommendations.",
    predPatientMetrics: "PATIENT METRICS",
    predHealthInfo: "Health Information",
    predAge: "Age (years)",
    predGender: "Gender",
    predBmi: "Body Mass Index (BMI)",
    predGlucose: "Blood Glucose Level (mg/dL)",
    predBp: "Systolic Blood Pressure (mmHg)",
    predSubmit: "Get AI Prediction",
    predAnalyzing: "Analyzing Health Data...",
    predReset: "Reset",
    predResultTitle: "Prediction Result",
    predWhyTitle: "Why This Insight Was Generated",
    predRecTitle: "Personalized Health Recommendations",
    predDiscussBtn: "Discuss with Care Assistant",
    predHospitalsBtn: "Find Nearby Hospitals",
    histEyebrow: "HEALTH RECORD LOG",
    histTitle: "Prediction History",
    histSub:
      "Track your previous AI health screening assessments, submitted vitals, and health metric trends over time.",
    histEmptyTitle: "No Predictions Yet",
    histEmptyDesc:
      "You haven't completed any health screenings yet. Run your first AI health prediction to start tracking your records here.",

    // Guided Care Assistant
    careEyebrow: "GUIDED CARE WORKSPACE",
    careTitle: "AI Symptom Care Assistant",
    careSub:
      "Talk to our assistant on the left about any health problem. Based on your choice, view safe home remedies or nearby doctors and in-app map route directions on the right.",
    careClearChat: "Clear Chat",
    careChatOnlyTag: "Chat only — not a diagnosis",
    careIncludeVitals: "Include latest health vitals",
    careEmptyHeading: "Tell me what problem you are facing",
    careEmptyDesc:
      "Describe your symptoms in your preferred language. I will explain possible causes and ask whether you prefer a doctor or home remedies.",
    careInputPlaceholder: "Write your health problem or symptoms here...",
    careSend: "Send",
    careSending: "Sending...",
    carePermissionEyebrow: "NEXT STEP PERMISSION",
    carePermissionQuestion:
      "Would you like to consult a Doctor or try safe Home Remedies?",
    careBtnRemedies: "Try Home Remedies",
    careBtnDoctor: "Consult Doctor & Map",
    careTabGuide: "Care Guide",
    careTabRemedies: "Home Remedies",
    careTabDoctors: "Doctors & Map",
    careYourLocation: "YOUR CURRENT LOCATION",
    careLocNotSet: "Location not set yet",
    careChange: "Change",
    careSetLoc: "Set Location",
    careHowWorks: "How Guided Care Works",
    careStep1: "Describe your problem in the chatbot on the left.",
    careStep2: "Review possible insights and whether the issue looks mild or urgent.",
    careStep3:
      "Choose your path: view Home Remedies here or see Nearby Hospitals and turn-by-turn map route directions using your current location.",
    careRemediesHeading: "HOME REMEDIES & SELF-CARE",
    carePrecautions: "Precautions (What to Avoid)",
    careWhenDoctor: "When to Visit a Doctor Immediately",
    careSwitchDoctorBtn: "Consult a Doctor & Show Nearby Hospitals",

    // Hospitals & In-App Navigation
    hospEyebrow: "OPENSTREETMAP HEALTHCARE DIRECTORY",
    hospTitle: "Hospital Recommendations & Map",
    hospSub:
      "Search real nearby hospitals and clinics with in-app turn-by-turn route navigation.",
    hospSearchPlaceholder: "Enter city, neighborhood, or postal code",
    hospFindBtn: "Find Hospitals",
    hospSearching: "Searching...",
    hospMyLocBtn: "Use My Location",
    hospRouteTo: "Route to",
    hospStartNav: "Start Directions",
    hospStopNav: "Stop Directions",
    hospTrackLive: "Track Live GPS",
    hospStopLive: "Stop GPS Tracking",
    hospDirectionsHeading: "Turn-by-Turn In-App Route",
    hospCalculatingRoute: "Calculating in-app route...",
    hospYouAreHere: "Your Position",
    hospAway: "away",
    hospMinDrive: "min drive",
    hospStepNext: "Next Step",
    hospStepPrev: "Prev Step",
    hospShowAllRoute: "Show Full Route",
  },

  hi: {
    // Navbar & Footer
    navHome: "होम",
    navCareAssistant: "केयर असिस्टेंट",
    navDashboard: "डैशबोर्ड",
    navPredict: "AI जांच",
    navHistory: "इतिहास",
    navHospitals: "अस्पताल",
    navLogin: "लॉगिन",
    navGetStarted: "शुरू करें",
    navSetLocation: "लोकेशन सेट करें",
    navLogout: "लॉगआउट",
    langChooseLabel: "भाषा:",
    footerTagline:
      "स्वास्थ्य जानकारी, वाइटल ट्रैकिंग और जागरूकता के लिए AI-सहायता प्राप्त हेल्थकेयर प्लेटफ़ॉर्म।",
    footerPlatform: "प्लेटफ़ॉर्म",
    footerDisclaimerTitle: "चिकित्सा अस्वीकरण",
    footerDisclaimerBody:
      "MediPredict AI केवल जानकारी और जागरूकता के लिए है। यह कोई पक्का मेडिकल निदान नहीं है और न ही डॉक्टर की सलाह का विकल्प है।",

    // Home
    homeBadge: "AI-आधारित स्वास्थ्य स्क्रीनिंग सहायक",
    homeTitleStart: "स्मार्ट स्वास्थ्य जानकारी,",
    homeTitleAccent: "सरल और स्पष्ट रूप में",
    homeSubtitle:
      "MediPredict AI आपकी उम्र, BMI, ब्लड शुगर और ब्लड प्रेशर का विश्लेषण करता है और लक्षणों के आधार पर घरेलू उपाय या नजदीकी अस्पताल व इन-ऐप रास्ता दिखाता है।",
    homeStartBtn: "मुफ्त शुरू करें",
    homeSignInBtn: "लॉगिन करें",
    homeCareBtn: "केयर असिस्टेंट खोलें",
    homeDashboardBtn: "डैशबोर्ड खोलें",
    homeTrust1: "JWT और Argon2 सुरक्षित",
    homeTrust2: "5 मुख्य स्वास्थ्य मापदंड",
    homeTrust3: "डॉक्टर-प्रथम सुरक्षा चेतावनी",
    homePreviewEyebrow: "उदाहरण कार्यप्रणाली",
    homePreviewTitle: "स्वास्थ्य वाइटल मूल्यांकन",
    homePreviewReady: "AI तैयार",
    homePreviewOutputTitle: "मार्गदर्शित देखभाल और जांच",
    homePreviewOutputDesc:
      "लक्षण चैट, अलग पैनल में घरेलू उपचार और ऐप के अंदर ही मैप पर अस्पताल का रास्ता।",
    homeHowEyebrow: "यह कैसे काम करता है",
    homeHowTitle: "तीन आसान चरणों में स्वास्थ्य मार्गदर्शन",
    homeHowSub: "सरल, तेज़ और जिम्मेदार स्वास्थ्य जागरूकता के लिए निर्मित।",
    homeStep1Title: "लोकेशन और समस्या बताएं",
    homeStep1Desc:
      "लॉगिन के बाद अपनी वर्तमान लोकेशन चुनें और अपनी भाषा में केयर असिस्टेंट से बात करें।",
    homeStep2Title: "अपना विकल्प चुनें",
    homeStep2Desc:
      "हल्की समस्या होने पर घरेलू उपाय देखें या डॉक्टर से मिलने के लिए नजदीकी अस्पताल चुनें।",
    homeStep3Title: "ऐप में रास्ता देखें",
    homeStep3Desc:
      "किसी भी अस्पताल को चुनकर ऐप के अंदर ही मैप पर दूरी, समय और मोड़-दर-मोड़ रास्ता देखें।",
    homeCapEyebrow: "प्रमुख विशेषताएं",
    homeCapTitle: "MediPredict AI क्यों चुनें?",
    homeCapSub: "आधुनिक सुरक्षा, स्पष्ट AI मार्गदर्शन और आसान उपयोगिता।",
    homeCap1Title: "AI स्वास्थ्य स्क्रीनिंग",
    homeCap1Desc:
      "आपके स्वास्थ्य आंकड़ों का विश्लेषण करके संभावित स्वास्थ्य जोखिम की जानकारी देता है।",
    homeCap2Title: "सरल व्याख्या",
    homeCap2Desc:
      "बिना कठिन मेडिकल शब्दों के आसान भाषा में कारण और जीवनशैली सुझाव देता है।",
    homeCap3Title: "जांच इतिहास",
    homeCap3Desc:
      "अपनी पिछली सभी जांच, BMI, शुगर और ब्लड प्रेशर रिकॉर्ड कभी भी देखें।",
    homeCap4Title: "AI केयर असिस्टेंट",
    homeCap4Desc:
      "हिंदी, हिंग्लिश या अंग्रेजी में अपनी समस्या बताएं और घरेलू उपाय या डॉक्टर चुनें।",
    homeCap5Title: "इन-ऐप अस्पताल मैप",
    homeCap5Desc:
      "OpenStreetMap से वास्तविक नजदीकी अस्पताल खोजें और ऐप के भीतर ही पूरा रास्ता देखें।",
    homeCap6Title: "सुरक्षित स्वास्थ्य खाता",
    homeCap6Desc:
      "आपका डेटा Argon2 पासवर्ड हैशिंग और JWT सुरक्षा से सुरक्षित रहता है।",
    homeNoticeTitle: "महत्वपूर्ण चिकित्सा सूचना",
    homeNoticeBody:
      "MediPredict AI केवल जानकारी के लिए है। यह कोई पक्का मेडिकल निदान नहीं है; गंभीर लक्षण या इलाज के लिए योग्य डॉक्टर से परामर्श अवश्य लें।",

    // Auth
    loginTitle: "वापसी पर स्वागत है",
    loginSub: "अपने MediPredict AI खाते में साइन इन करें",
    emailLabel: "ईमेल पता",
    passwordLabel: "पासवर्ड",
    signInBtn: "साइन इन करें",
    signingInBtn: "लॉगिन हो रहा है...",
    noAccountText: "खाता नहीं है?",
    createFreeAccountLink: "नया खाता बनाएं",
    signupTitle: "खाता बनाएं",
    signupSub: "अपनी स्वास्थ्य जांच और मार्गदर्शन के लिए जुड़ें",
    fullNameLabel: "पूरा नाम",
    confirmPasswordLabel: "पासवर्ड की पुष्टि करें",
    createAccountBtn: "खाता बनाएं",
    creatingAccountBtn: "खाता बन रहा है...",
    haveAccountText: "पहले से खाता है?",
    signInHereLink: "यहाँ लॉगिन करें",

    // Location Modal
    locEyebrow: "व्यक्तिगत देखभाल सेटअप",
    locTitle: "अपनी वर्तमान लोकेशन बताएं",
    locDesc:
      "कृपया अपनी वर्तमान लोकेशन साझा करें ताकि जरूरत पड़ने पर हम आपके आसपास के वास्तविक अस्पताल और मैप का रास्ता दिखा सकें।",
    locGpsBtn: "मेरी वर्तमान लोकेशन (GPS) उपयोग करें",
    locDetecting: "लोकेशन खोजी जा रही है...",
    locOrCity: "या अपना शहर / क्षेत्र लिखें",
    locPlaceholder: "जैसे: अहमदाबाद, मुंबई, दिल्ली...",
    locSave: "सहेजें",
    locPrivacy: "केवल नजदीकी अस्पताल खोजने के लिए उपयोग होता है।",
    locSkip: "अभी छोड़ें",

    // Dashboard
    dashEyebrow: "स्वास्थ्य एनालिटिक्स डैशबोर्ड",
    dashWelcome: "स्वागत है",
    dashSub:
      "अपनी पिछली जांच, सहेजी गई लोकेशन देखें और केयर असिस्टेंट या नई जांच शुरू करें।",
    dashNewPred: "नई जांच",
    dashTotalScreenings: "कुल जांच",
    dashLatestScreening: "नवीनतम जांच",
    dashLatestVitals: "नवीनतम वाइटल्स",
    dashAccountSecurity: "खाता सुरक्षा",
    dashProtected: "सुरक्षित",
    dashRecentActivity: "हाल की गतिविधि",
    dashLatestTitle: "नवीनतम स्वास्थ्य जांच",
    dashViewAll: "सभी देखें",
    dashQuickActions: "त्वरित कार्य",
    dashHealthTools: "स्वास्थ्य उपकरण",
    dashAccount: "खाता",
    dashProfile: "आपकी प्रोफ़ाइल",
    dashSavedLocation: "सहेजी गई लोकेशन",

    // Predict & History
    predEyebrow: "AI स्वास्थ्य स्क्रीनिंग",
    predTitle: "AI स्वास्थ्य जांच",
    predSub:
      "सरल व्याख्या और स्वास्थ्य सुझाव पाने के लिए नीचे अपने स्वास्थ्य आंकड़े दर्ज करें।",
    predPatientMetrics: "मरीज के आंकड़े",
    predHealthInfo: "स्वास्थ्य जानकारी",
    predAge: "उम्र (वर्ष)",
    predGender: "लिंग",
    predBmi: "बॉडी मास इंडेक्स (BMI)",
    predGlucose: "ब्लड ग्लूकोज (mg/dL)",
    predBp: "सिस्टोलिक ब्लड प्रेशर (mmHg)",
    predSubmit: "AI जांच परिणाम देखें",
    predAnalyzing: "डेटा का विश्लेषण हो रहा है...",
    predReset: "रीसेट",
    predResultTitle: "जांच परिणाम",
    predWhyTitle: "यह जानकारी क्यों दी गई",
    predRecTitle: "व्यक्तिगत स्वास्थ्य सुझाव",
    predDiscussBtn: "केयर असिस्टेंट से बात करें",
    predHospitalsBtn: "नजदीकी अस्पताल देखें",
    histEyebrow: "स्वास्थ्य रिकॉर्ड लॉग",
    histTitle: "जांच इतिहास",
    histSub: "अपनी पिछली स्वास्थ्य जांच और वाइटल्स का पूरा रिकॉर्ड देखें।",
    histEmptyTitle: "अभी कोई जांच नहीं है",
    histEmptyDesc:
      "आपने अभी तक कोई स्वास्थ्य जांच नहीं की है। रिकॉर्ड देखने के लिए अपनी पहली जांच करें।",

    // Guided Care Assistant
    careEyebrow: "मार्गदर्शित देखभाल कार्यक्षेत्र",
    careTitle: "AI लक्षण केयर असिस्टेंट",
    careSub:
      "बाईं ओर चैटबॉट से अपनी समस्या बताएं। आपकी पसंद के अनुसार दाईं ओर अलग पैनल में घरेलू उपाय या नजदीकी अस्पताल व इन-ऐप मैप रास्ता दिखेगा।",
    careClearChat: "चैट साफ़ करें",
    careChatOnlyTag: "केवल बातचीत — निदान नहीं",
    careIncludeVitals: "नवीनतम जांच वाइटल्स शामिल करें",
    careEmptyHeading: "बताएं कि आपको क्या समस्या है",
    careEmptyDesc:
      "अपने लक्षण बताएं। असिस्टेंट संभावित कारण समझाएगा और पूछेगा कि आप डॉक्टर को दिखाना चाहते हैं या घरेलू उपचार करना चाहते हैं।",
    careInputPlaceholder: "यहाँ अपनी स्वास्थ्य समस्या या लक्षण लिखें...",
    careSend: "भेजें",
    careSending: "भेज रहा है...",
    carePermissionEyebrow: "अगले चरण की अनुमति",
    carePermissionQuestion:
      "क्या आप डॉक्टर को दिखाना चाहते हैं या सुरक्षित घरेलू उपाय देखना चाहते हैं?",
    careBtnRemedies: "घरेलू उपाय देखें",
    careBtnDoctor: "डॉक्टर और रास्ता देखें",
    careTabGuide: "मार्गदर्शन",
    careTabRemedies: "घरेलू उपाय",
    careTabDoctors: "डॉक्टर और मैप",
    careYourLocation: "आपकी वर्तमान लोकेशन",
    careLocNotSet: "लोकेशन सेट नहीं है",
    careChange: "बदलें",
    careSetLoc: "लोकेशन सेट करें",
    careHowWorks: "यह कैसे काम करता है",
    careStep1: "बाईं ओर चैटबॉट में अपनी स्वास्थ्य समस्या बताएं।",
    careStep2: "समस्या सामान्य है या गंभीर, इसकी जानकारी देखें।",
    careStep3:
      "अपनी पसंद चुनें: दाईं ओर घरेलू उपाय देखें या अपनी लोकेशन के अनुसार अस्पताल और मैप का रास्ता देखें।",
    careRemediesHeading: "घरेलू उपाय और देखभाल",
    carePrecautions: "सावधानियां (क्या न करें)",
    careWhenDoctor: "डॉक्टर के पास तुरंत कब जाएं",
    careSwitchDoctorBtn: "डॉक्टर को दिखाएं और नजदीकी अस्पताल देखें",

    // Hospitals & In-App Navigation
    hospEyebrow: "OPENSTREETMAP अस्पताल निर्देशिका",
    hospTitle: "अस्पताल सुझाव और मैप रास्ता",
    hospSub:
      "अपने आसपास के वास्तविक अस्पताल खोजें और ऐप के अंदर ही पूरा रास्ता देखें।",
    hospSearchPlaceholder: "शहर, क्षेत्र या पिनकोड लिखें",
    hospFindBtn: "अस्पताल खोजें",
    hospSearching: "खोज रहा है...",
    hospMyLocBtn: "मेरी लोकेशन",
    hospRouteTo: "रास्ता:",
    hospStartNav: "दिशा शुरू करें",
    hospStopNav: "दिशा रोकें",
    hospTrackLive: "लाइव GPS ट्रैक करें",
    hospStopLive: "GPS रोकें",
    hospDirectionsHeading: "इन-ऐप मोड़-दर-मोड़ रास्ता",
    hospCalculatingRoute: "मैप रास्ता तैयार हो रहा है...",
    hospYouAreHere: "आपकी वर्तमान स्थिति",
    hospAway: "दूर",
    hospMinDrive: "मिनट ड्राइव",
    hospStepNext: "अगला मोड़",
    hospStepPrev: "पिछला मोड़",
    hospShowAllRoute: "पूरा रास्ता देखें",
  },

  hinglish: {
    // Navbar & Footer
    navHome: "Home",
    navCareAssistant: "Care Assistant",
    navDashboard: "Dashboard",
    navPredict: "AI Check",
    navHistory: "History",
    navHospitals: "Hospitals",
    navLogin: "Login",
    navGetStarted: "Shuru Karein",
    navSetLocation: "Location Set Karein",
    navLogout: "Logout",
    langChooseLabel: "Bhasha:",
    footerTagline:
      "AI-powered healthcare wellness platform: vitals analysis, symptom guidance, home remedies aur hospital route navigation.",
    footerPlatform: "Platform",
    footerDisclaimerTitle: "Medical Disclaimer",
    footerDisclaimerBody:
      "MediPredict AI sirf jaankari aur guidance ke liye hai. Ye confirmed medical diagnosis nahi hai aur doctor ke ilaaj ka substitute nahi hai.",

    // Home
    homeBadge: "AI-Assisted Healthcare Screening Platform",
    homeTitleStart: "Smart Health Guidance,",
    homeTitleAccent: "Aapki Apni Bhasha Mein",
    homeSubtitle:
      "MediPredict AI aapki age, BMI, glucose aur blood pressure analyze karta hai — aur login ke baad aapki current location ke hisab se chatbot, gharelu upchar ya nazdeeki hospital + map route dikhata hai.",
    homeStartBtn: "Free Account Banayein",
    homeSignInBtn: "Login Karein",
    homeCareBtn: "Care Assistant Kholein",
    homeDashboardBtn: "Dashboard Kholein",
    homeTrust1: "JWT & Argon2 Surakshit",
    homeTrust2: "5 Core Health Metrics",
    homeTrust3: "Doctor-First Safety Rules",
    homePreviewEyebrow: "WORKFLOW PREVIEW",
    homePreviewTitle: "Patient Vitals Check",
    homePreviewReady: "AI Ready",
    homePreviewOutputTitle: "Chatbot, Gharelu Upchar & Route Map",
    homePreviewOutputDesc:
      "Left me chatbot se baat karein, aur right panel me gharelu upchar ya nazdeeki hospital ka map rasta dekhein.",
    homeHowEyebrow: "KAISE KAAM KARTA HAI",
    homeHowTitle: "3 Aasaan Steps Mein Health Guidance",
    homeHowSub: "Fast, clear aur safe healthcare awareness ke liye.",
    homeStep1Title: "Location & Problem Batayein",
    homeStep1Desc:
      "Login karte hi current location set karein aur chatbot ko apni problem batayein.",
    homeStep2Title: "Apni Choice Chunein",
    homeStep2Desc:
      "Agar problem critical na ho to chatbot poochega: Doctor ko dikhana hai ya Gharelu Upchar chahiye.",
    homeStep3Title: "App Ke Andar Route Dekhein",
    homeStep3Desc:
      "Hospital select karte hi app ke map me hi aapki position, distance aur step-by-step rasta dikhega.",
    homeCapEyebrow: "PLATFORM FEATURES",
    homeCapTitle: "MediPredict AI Kyun Chunein?",
    homeCapSub: "Safe AI screening, simple explanations aur live map guidance.",
    homeCap1Title: "AI Health Screening",
    homeCap1Desc:
      "Age, BMI, glucose aur BP ke basis par health risk indicators batata hai.",
    homeCap2Title: "Aasaan Explanation",
    homeCap2Desc:
      "Bina mushkil medical terms ke simple bhasha me samjhata hai aur healthy tips deta hai.",
    homeCap3Title: "Prediction History",
    homeCap3Desc:
      "Apne purane saare health records aur trends kabhi bhi review karein.",
    homeCap4Title: "AI Care Chatbot",
    homeCap4Desc:
      "Sirf baat karne ke liye chatbot — problem samajh kar Doctor ya Home Remedy ki permission leta hai.",
    homeCap5Title: "In-App Hospital Map",
    homeCap5Desc:
      "Koi external site nahi khulegi — OpenStreetMap se real hospitals aur turn-by-turn rasta yahi dikhega.",
    homeCap6Title: "Surakshit Account",
    homeCap6Desc:
      "Argon2 password hashing aur JWT token protection ke saath.",
    homeNoticeTitle: "Zaroori Medical Soochna",
    homeNoticeBody:
      "MediPredict AI sirf informational screening tool hai. Ye doctor ka diagnosis nahi hai; serious symptoms me turant physician se milein.",

    // Auth
    loginTitle: "Welcome Back",
    loginSub: "Apne MediPredict AI account me login karein",
    emailLabel: "Email Address",
    passwordLabel: "Password",
    signInBtn: "Login Karein",
    signingInBtn: "Login ho raha hai...",
    noAccountText: "Account nahi hai?",
    createFreeAccountLink: "Naya account banayein",
    signupTitle: "Account Banayein",
    signupSub: "Apna MediPredict AI health account shuru karein",
    fullNameLabel: "Poora Naam",
    confirmPasswordLabel: "Password Confirm Karein",
    createAccountBtn: "Account Banayein",
    creatingAccountBtn: "Account ban raha hai...",
    haveAccountText: "Pehle se account hai?",
    signInHereLink: "Yahan login karein",

    // Location Modal
    locEyebrow: "CARE SETUP",
    locTitle: "Apni Current Location Batayein",
    locDesc:
      "Login ke baad apni current location set karein taaki doctor choose karne par hum aapke paas ke real hospitals aur map route dikha sakein.",
    locGpsBtn: "Meri Current Location (GPS) Use Karein",
    locDetecting: "Location dhoondh raha hai...",
    locOrCity: "ya apna city / area likhein",
    locPlaceholder: "Jaise: Ahmedabad, Mumbai, Delhi...",
    locSave: "Save Karein",
    locPrivacy: "Sirf nazdeeki OpenStreetMap hospitals dikhane ke liye use hota hai.",
    locSkip: "Abhi skip karein",

    // Dashboard
    dashEyebrow: "HEALTH ANALYTICS WORKSPACE",
    dashWelcome: "Swagat hai",
    dashSub:
      "Apne health screenings, saved location dekhein aur Care Assistant ya new checkup start karein.",
    dashNewPred: "Naya Health Check",
    dashTotalScreenings: "Total Screenings",
    dashLatestScreening: "Latest Result",
    dashLatestVitals: "Latest Vitals",
    dashAccountSecurity: "Account Security",
    dashProtected: "Surakshit",
    dashRecentActivity: "RECENT ACTIVITY",
    dashLatestTitle: "Latest Health Predictions",
    dashViewAll: "Sab Dekhein",
    dashQuickActions: "QUICK ACTIONS",
    dashHealthTools: "Health Tools",
    dashAccount: "ACCOUNT",
    dashProfile: "Aapki Profile",
    dashSavedLocation: "Saved Location",

    // Predict & History
    predEyebrow: "AI HEALTH SCREENING",
    predTitle: "AI Health Prediction",
    predSub:
      "Apne health numbers daalein aur simple explanation aur wellness tips paayein.",
    predPatientMetrics: "PATIENT METRICS",
    predHealthInfo: "Health Details",
    predAge: "Age (saal)",
    predGender: "Gender",
    predBmi: "BMI (Body Mass Index)",
    predGlucose: "Blood Glucose (mg/dL)",
    predBp: "Systolic Blood Pressure (mmHg)",
    predSubmit: "AI Prediction Dekhein",
    predAnalyzing: "Health data check ho raha hai...",
    predReset: "Reset",
    predResultTitle: "Prediction Result",
    predWhyTitle: "Ye Result Kyun Aaya",
    predRecTitle: "Health Recommendations",
    predDiscussBtn: "Care Assistant Se Baat Karein",
    predHospitalsBtn: "Nazdeeki Hospitals Dekhein",
    histEyebrow: "HEALTH RECORD LOG",
    histTitle: "Prediction History",
    histSub: "Apni saari purani health checks aur vitals yahan dekhein.",
    histEmptyTitle: "Abhi Koi Record Nahi",
    histEmptyDesc:
      "Aapne abhi tak koi prediction nahi ki hai. Pehla health check start karein.",

    // Guided Care Assistant
    careEyebrow: "GUIDED CARE WORKSPACE",
    careTitle: "AI Symptom Care Assistant",
    careSub:
      "Left me chatbot se apni problem batayein. Chatbot aapse permission lega — phir right side ke alag panel me Home Remedies ya Doctor Hospitals + Map Route khulega.",
    careClearChat: "Chat Clear Karein",
    careChatOnlyTag: "Sirf baat karne ke liye — diagnosis nahi",
    careIncludeVitals: "Latest health vitals include karein",
    careEmptyHeading: "Batayein aapko kya problem ho rahi hai",
    careEmptyDesc:
      "Apni takleef likhein. Bot samjhayega kya dikkat ho sakti hai aur poochega: Doctor ko dikhana hai ya Gharelu Upchar karna hai.",
    careInputPlaceholder: "Apni health problem ya symptoms yahan likhein...",
    careSend: "Bhejein",
    careSending: "Bhej raha hai...",
    carePermissionEyebrow: "AAPKI PERMISSION CHAHIYE",
    carePermissionQuestion:
      "Kya aap Doctor ko dikhana chahte hain ya Gharelu Upchar (Home Remedies) karna chahte hain?",
    careBtnRemedies: "Gharelu Upchar Dekhein",
    careBtnDoctor: "Doctor & Map Rasta Dekhein",
    careTabGuide: "Guide",
    careTabRemedies: "Gharelu Upchar",
    careTabDoctors: "Doctor & Map",
    careYourLocation: "AAPKI CURRENT LOCATION",
    careLocNotSet: "Location abhi set nahi hai",
    careChange: "Badlein",
    careSetLoc: "Location Set Karein",
    careHowWorks: "Care Flow Kaise Kaam Karta Hai",
    careStep1: "Left side chatbot me apni health problem batayein.",
    careStep2:
      "Bot batayega kya problem ho sakti hai aur critical hai ya normal.",
    careStep3:
      "Normal hone par choose karein: Right panel me acche Gharelu Upchar dekhein ya apni location ke hisab se Hospitals aur Map par pura rasta dekhein.",
    careRemediesHeading: "GHARELU UPCHAR & SELF-CARE",
    carePrecautions: "Savdhaniyan (Kya Avoid Karein)",
    careWhenDoctor: "Doctor Ko Turant Kab Dikhana Hai",
    careSwitchDoctorBtn: "Doctor Ko Dikhana Hai — Hospitals Dekhein",

    // Hospitals & In-App Navigation
    hospEyebrow: "OPENSTREETMAP HOSPITAL DIRECTORY",
    hospTitle: "Hospital Recommendations & Route Map",
    hospSub:
      "Apni location ke aas-paas ke real hospitals dekhein aur bina kisi external site ke yahi map par rasta start karein.",
    hospSearchPlaceholder: "City, area ya pincode daalein",
    hospFindBtn: "Hospitals Khojein",
    hospSearching: "Dhoondh raha hai...",
    hospMyLocBtn: "Meri Location",
    hospRouteTo: "Rasta:",
    hospStartNav: "Direction Start Karein",
    hospStopNav: "Direction Rokein",
    hospTrackLive: "Live GPS Track",
    hospStopLive: "GPS Band Karein",
    hospDirectionsHeading: "Map Par Step-by-Step Rasta",
    hospCalculatingRoute: "Rasta calculate ho raha hai...",
    hospYouAreHere: "Aap Yahan Hain",
    hospAway: "door",
    hospMinDrive: "min drive",
    hospStepNext: "Agla Step",
    hospStepPrev: "Pichla Step",
    hospShowAllRoute: "Poora Route Dekhein",
  },
};

export function translate(lang, key) {
  const dict = translations[lang] || translations.en;
  return dict[key] ?? translations.en[key] ?? key;
}
