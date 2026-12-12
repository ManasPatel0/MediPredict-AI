export function validateEmail(email) {
  const trimmed = String(email || "").trim();
  if (!trimmed) return "Email address is required.";
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!pattern.test(trimmed)) return "Please enter a valid email address.";
  return "";
}

export function getPasswordStrength(password) {
  const value = String(password || "");
  if (!value) return { score: 0, label: "", tone: "neutral" };

  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", tone: "danger" };
  if (score === 2) return { score: 2, label: "Fair", tone: "warning" };
  if (score === 3) return { score: 3, label: "Good", tone: "info" };
  return { score: 4, label: "Strong", tone: "success" };
}

export function validateHealthInputs({
  age,
  gender,
  bmi,
  glucose,
  bloodPressure,
}) {
  const errors = {};

  const parsedAge = Number(age);
  if (age === "" || Number.isNaN(parsedAge) || !Number.isInteger(parsedAge)) {
    errors.age = "Enter age as a whole number.";
  } else if (parsedAge < 1 || parsedAge > 120) {
    errors.age = "Age must be between 1 and 120 years.";
  }

  if (!["Male", "Female", "Other"].includes(gender)) {
    errors.gender = "Please select a valid gender option.";
  }

  const parsedBmi = Number(bmi);
  if (bmi === "" || Number.isNaN(parsedBmi)) {
    errors.bmi = "Enter a valid BMI value.";
  } else if (parsedBmi < 10 || parsedBmi > 80) {
    errors.bmi = "BMI must be between 10 and 80 kg/m².";
  }

  const parsedGlucose = Number(glucose);
  if (glucose === "" || Number.isNaN(parsedGlucose)) {
    errors.glucose = "Enter a valid blood glucose level.";
  } else if (parsedGlucose < 20 || parsedGlucose > 600) {
    errors.glucose = "Glucose must be between 20 and 600 mg/dL.";
  }

  const parsedBp = Number(bloodPressure);
  if (bloodPressure === "" || Number.isNaN(parsedBp)) {
    errors.bloodPressure = "Enter a valid systolic blood pressure.";
  } else if (parsedBp < 40 || parsedBp > 260) {
    errors.bloodPressure = "Systolic BP must be between 40 and 260 mmHg.";
  }

  return errors;
}

export function classifyBmi(bmi) {
  const v = Number(bmi);
  if (!Number.isFinite(v)) return { label: "—", tone: "neutral" };
  if (v < 18.5) return { label: "Underweight", tone: "info" };
  if (v < 25) return { label: "Normal", tone: "success" };
  if (v < 30) return { label: "Overweight", tone: "warning" };
  return { label: "Obese Range", tone: "danger" };
}

export function classifyGlucose(glucose) {
  const v = Number(glucose);
  if (!Number.isFinite(v)) return { label: "—", tone: "neutral" };
  if (v < 70) return { label: "Low", tone: "warning" };
  if (v < 100) return { label: "Normal (Fasting)", tone: "success" };
  if (v < 126) return { label: "Prediabetes Range", tone: "warning" };
  return { label: "Elevated", tone: "danger" };
}

export function classifyBloodPressure(bp) {
  const v = Number(bp);
  if (!Number.isFinite(v)) return { label: "—", tone: "neutral" };
  if (v < 90) return { label: "Low", tone: "warning" };
  if (v < 120) return { label: "Normal", tone: "success" };
  if (v < 130) return { label: "Elevated", tone: "warning" };
  return { label: "High Range", tone: "danger" };
}

export function hasValidConfidence(confidence) {
  return (
    confidence !== null &&
    confidence !== undefined &&
    confidence !== "" &&
    Number.isFinite(Number(confidence))
  );
}
