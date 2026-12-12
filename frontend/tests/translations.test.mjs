import test from "node:test";
import assert from "node:assert/strict";

import { translate, translations } from "../src/i18n/translations.js";

test("all translation keys exist across en, hi, and hinglish", () => {
  const baseKeys = Object.keys(translations.en);
  assert.ok(baseKeys.length > 50);

  for (const lang of ["hi", "hinglish"]) {
    for (const key of baseKeys) {
      assert.ok(
        typeof translations[lang][key] === "string" &&
          translations[lang][key].trim().length > 0,
        `Missing translation key "${key}" in "${lang}"`
      );
    }
  }
});

test("translate helper resolves localized labels with safe fallback", () => {
  assert.equal(translate("hinglish", "careBtnRemedies"), "Gharelu Upchar Dekhein");
  assert.equal(translate("hi", "navLogin"), "लॉगिन");
  assert.equal(translate("unknown", "navLogin"), "Login");
});
