// Vendor pitches (marketing, review and lead sellers) typed into the contact form by people or browsers that
// pass the human check. A pitch is saved in GHL with the tag spam-suspected and no alert is sent, so lead counts
// stay clean. The same rule runs on the All County site (ClickUp 1k61qurc1we).
//
// Strong phrases are things a customer would not write. Weak phrases can appear in a real message, so it takes
// two of them. Known pitch sender domains are strong on their own. Returns the reason, or "" for a normal lead.

const PITCH_DOMAINS = ["scalelogangrowth.com", "arkenwell.com"];

const STRONG_PHRASES: Array<[RegExp, string]> = [
  [/[$]\s*99\s*pilot/i, "dollar pilot offer"],
  [/\bdeal origination\b/i, "deal origination"],
  [/\bi\s+(?:made|built|created)\s+(?:you|your|mhg)\b[^.\n]{0,60}\bads?\b/i, "I made you an ad"],
];

const WEAK_PHRASES: RegExp[] = [
  /\bnot a customer\b/i, // a real prospect can write "I'm not a customer yet", so it needs a second signal
  /\bplease do not call\b/i,
  /\breview engine\b/i,
  /\b(?:lead generation|lead gen|seo services?|marketing services?|marketing agency)\b/i,
  /\b(?:we|i)\s+(?:help|offer|provide|specialize)[^.\n]{0,80}\b(?:leads|reviews|marketing|seo|ads)\b/i,
];

export function vendorPitchReason(input: {
  email?: string;
  message?: string;
  project_type?: string;
  project_address?: string;
}): string {
  const domain = String(input.email || "").toLowerCase().split("@")[1] || "";
  if (domain && PITCH_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`))) {
    return `pitch sender domain ${domain}`;
  }
  const text = `${input.message || ""} ${input.project_type || ""} ${input.project_address || ""}`;
  for (const [re, label] of STRONG_PHRASES) {
    if (re.test(text)) return `pitch phrase: ${label}`;
  }
  const weak = WEAK_PHRASES.filter((re) => re.test(text)).length;
  if (weak >= 2) return `pitch phrases (${weak})`;
  return "";
}
