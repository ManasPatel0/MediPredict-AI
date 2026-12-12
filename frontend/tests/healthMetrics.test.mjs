import test from "node:test";
import assert from "node:assert/strict";

import {
  classifyBloodPressure,
  classifyBmi,
  classifyGlucose,
  getPasswordStrength,
  hasValidConfidence,
  validateEmail,
  validateHealthInputs,
} from "../src/utils/healthMetrics.js";

test("validateEmail rejects empty or malformed addresses and accepts valid emails", () => {
  assert.notEqual(validateEmail(""), "");
  assert.notEqual(validateEmail("not-an-email"), "");
  assert.equal(validateEmail("clinician@example.com"), "");
});

test("getPasswordStrength distinguishes weak and strong passwords", () => {
  assert.equal(getPasswordStrength("abc").tone, "danger");
  assert.equal(getPasswordStrength("StrongPass123!").tone, "success");
});

test("validateHealthInputs validates all five clinical fields", () => {
  const invalid = validateHealthInputs({
    age: "150",
    gender: "Unknown",
    bmi: "5",
    glucose: "10",
    bloodPressure: "300",
  });
  assert.ok(invalid.age);
  assert.ok(invalid.gender);
  assert.ok(invalid.bmi);
  assert.ok(invalid.glucose);
  assert.ok(invalid.bloodPressure);

  const valid = validateHealthInputs({
    age: "35",
    gender: "Female",
    bmi: "22.5",
    glucose: "92",
    bloodPressure: "118",
  });
  assert.deepEqual(valid, {});
});

test("clinical classifications categorize BMI, glucose, and blood pressure accurately", () => {
  assert.equal(classifyBmi(22.0).label, "Normal");
  assert.equal(classifyBmi(31.2).tone, "danger");
  assert.equal(classifyGlucose(92).label, "Normal (Fasting)");
  assert.equal(classifyGlucose(140).tone, "danger");
  assert.equal(classifyBloodPressure(116).label, "Normal");
  assert.equal(classifyBloodPressure(142).tone, "danger");
});

test("hasValidConfidence detects only numeric non-null confidence scores", () => {
  assert.equal(hasValidConfidence(null), false);
  assert.equal(hasValidConfidence(undefined), false);
  assert.equal(hasValidConfidence(""), false);
  assert.equal(hasValidConfidence(95), true);
  assert.equal(hasValidConfidence(0), true);
});
