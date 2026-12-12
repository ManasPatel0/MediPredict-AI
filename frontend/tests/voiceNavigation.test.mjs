import test from "node:test";
import assert from "node:assert/strict";

import { formatSpokenNavigationStep } from "../src/utils/voiceNavigation.js";

test("formatSpokenNavigationStep formats left/right meter guidance across EN, HI, Hinglish", () => {
  const leftTurn = {
    maneuver_type: "turn",
    modifier: "left",
    street_name: "MG Road",
    distance_m: 100,
  };

  assert.equal(
    formatSpokenNavigationStep(leftTurn, "en"),
    "In 100 meters, turn left onto MG Road."
  );
  assert.equal(
    formatSpokenNavigationStep(leftTurn, "hinglish"),
    "100 meter ke baad, left turn lein MG Road par."
  );
  assert.equal(
    formatSpokenNavigationStep(leftTurn, "hi"),
    "100 मीटर बाद, बाएं मुड़ें MG Road पर।"
  );

  const rightKm = {
    maneuver_type: "turn",
    modifier: "right",
    street_name: "Ring Road",
    distance_m: 1200,
  };
  assert.match(formatSpokenNavigationStep(rightKm, "en"), /1\.2 kilometers.*turn right/i);
  assert.match(formatSpokenNavigationStep(rightKm, "hinglish"), /1\.2 kilometer.*right turn/i);

  const arrive = { maneuver_type: "arrive", distance_m: 0 };
  assert.match(formatSpokenNavigationStep(arrive, "en"), /arrived/i);
  assert.match(formatSpokenNavigationStep(arrive, "hinglish"), /pahunch gaye/i);
});
