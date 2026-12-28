// Run: node --test scripts/vendor-pitch.test.mjs
// Replays vendor pitch patterns from ClickUp 1k61qurcd0j through the check. No lead is sent anywhere.
import test from "node:test";
import assert from "node:assert/strict";
import { vendorPitchReason } from "../src/lib/vendor-pitch.ts";

const pitches = [
  { email: "hello@scalelogangrowth.com", message: "Quick idea for MHG" },
  { email: "team@mail.arkenwell.com", message: "Hi" },
  { email: "a@example.com", message: "I am not a customer. Please do not call, I have an offer for you." },
  { email: "b@example.com", message: "Try our $99 pilot for 30 days" },
  { email: "c@example.com", message: "I made MHG an ad, want to see it?" },
  { email: "d@example.com", message: "We do deal origination for contractors" },
  { email: "e@example.com", message: "Review Engine can help. We offer lead generation for builders." },
];
const real = [
  { email: "pat@gmail.com", message: "Looking to finish my basement in Pitman. Please do not call before 9am, text is best." },
  { email: "sam@yahoo.com", message: "Need a quote for a kitchen remodel and new siding." },
  { email: "lee@outlook.com", message: "Our reviews of other contractors were mixed. Can MHG do a 3 car garage addition?" },
  { email: "kim@gmail.com", message: "" },
  { email: "jo@gmail.com", message: "I'm not a customer yet, looking for a quote on a deck" },
];

test("vendor pitches are flagged with a reason", () => {
  for (const p of pitches) assert.notEqual(vendorPitchReason(p), "", JSON.stringify(p));
});
test("real leads are not flagged", () => {
  for (const r of real) assert.equal(vendorPitchReason(r), "", JSON.stringify(r));
});
