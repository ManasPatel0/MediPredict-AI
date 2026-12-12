import test from "node:test";
import assert from "node:assert/strict";

// Provide minimal browser globals for importing api.js in Node tests
globalThis.localStorage = {
  getItem: () => null,
  removeItem: () => {},
};
globalThis.window = {
  dispatchEvent: () => {},
};

const { extractApiError } = await import("../src/services/api.js");

test("extractApiError formats FastAPI 422 detail arrays into readable text", () => {
  const err = {
    response: {
      status: 422,
      data: {
        detail: [
          { loc: ["body", "glucose"], msg: "Input should be >= 20" },
          { loc: ["body", "age"], msg: "Input should be <= 120" },
        ],
      },
    },
  };
  const msg = extractApiError(err, "Fallback");
  assert.equal(msg, "glucose: Input should be >= 20 | age: Input should be <= 120");
});

test("extractApiError returns string detail or network/timeout guidance", () => {
  assert.equal(
    extractApiError({ response: { data: { detail: "Email already registered" } } }),
    "Email already registered"
  );
  assert.match(
    extractApiError({ code: "ECONNABORTED" }),
    /timed out/i
  );
  assert.match(
    extractApiError({}),
    /cannot connect/i
  );
});
