/**
 * POST /api/contact
 *
 * Server-side proxy for contact form submissions → GoHighLevel CRM.
 * Keeps GHL credentials off the client. Adds rate limiting + validation.
 *
 * Env vars required:
 *   GHL_API_KEY          - Private integration key
 *   GHL_LOCATION_ID      - GHL location ID
 *   GHL_FIELD_*          - Custom field IDs (see .env.local)
 *   GHL_PIPELINE_ID        - Pipeline ID
 *   GHL_STAGE_NEW_LEAD_ID  - First stage ID
 *   N8N_WEBHOOK_NEW_LEAD   - n8n webhook URL for new lead email notification
 */

import { NextRequest, NextResponse } from "next/server";
import { vendorPitchReason } from "@/lib/vendor-pitch";

const ROUTE_VERSION = "v5-no-silent-drops-2026-12-17";
// A submission we will not save is never answered with "success": the visitor sees an error and our phone
// number, and the reason is logged with console.error so it shows in Vercel runtime errors (2026-12-17).
const NOT_CONFIRMED = "We could not confirm your submission. Please try again or call (609) 712-2474.";
const CLOCK_TOLERANCE_MS = 120000; // phones run a little fast or slow; never drop a lead over clock drift
const GHL_API_BASE = "https://services.leadconnectorhq.com";
const GHL_API_VERSION = "2021-07-28";
const UPSERT_ENDPOINT = `${GHL_API_BASE}/contacts/upsert`;
const CREATE_ENDPOINT = `${GHL_API_BASE}/contacts/`;

interface ContactPayload {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  project_type?: string;
  project_address?: string;
  timeline?: string;
  message?: string;
  source?: string;
  website?: string;
  human_verified?: boolean;
  mouse_events?: number;
  verified_at_ms?: number;
  form_duration_ms?: number;
}

const MIN_FORM_FILL_MS = 2500;
const MIN_MOUSE_EVENTS = 2;

// ── Rate limiting (per IP: 10 submissions per 5 min) ────────────────────────
const rateMap = new Map<string, { count: number; reset: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const window = 5 * 60 * 1000;
  const entry = rateMap.get(ip);
  if (!entry || now > entry.reset) {
    rateMap.set(ip, { count: 1, reset: now + window });
    return true;
  }
  if (entry.count >= 10) return false;
  entry.count++;
  return true;
}

// ── Normalize phone to E.164 (required by GHL) ───────────────────────────────
function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return `+${digits}`; // best effort for international
}

// ── Build tag list from project type ─────────────────────────────────────────
function buildTags(projectType?: string): string[] {
  const tags = ["website-lead"];
  if (projectType) {
    tags.push(projectType.toLowerCase().replace(/[\s/]+/g, "-").replace(/[^a-z0-9-]/g, ""));
  }
  return tags.filter(Boolean);
}

export async function POST(req: NextRequest) {
  console.log(`[contact route ${ROUTE_VERSION}] incoming request`);

  // Rate limit
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      { status: 429 }
    );
  }

  // Parse
  let body: ContactPayload;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  // Validate required fields
  const { first_name, last_name, email, phone } = body;
  // Forms send one "Name" field, so a single-word name arrives with no last_name.
  if (!first_name || !email || !phone) {
    return NextResponse.json(
      { error: "Missing required fields: first_name, email, phone." },
      { status: 400 }
    );
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ error: "Invalid email address." }, { status: 400 });
  }

  // Honeypot: log only. Phones and password managers autofill hidden fields named "website",
  // so a filled honeypot is not proof of a bot. The human check below is the gate.
  if (body.website && body.website.trim() !== "") {
    console.error(`[${ROUTE_VERSION}] honeypot field was filled (log only, not dropped)`);
  }

  // Timing check: form filled in < 2.5s is almost certainly a bot.
  if (typeof body.form_duration_ms === "number" && body.form_duration_ms < MIN_FORM_FILL_MS) {
    console.error(`[${ROUTE_VERSION}] REJECTED timing check (${body.form_duration_ms}ms)`);
    return NextResponse.json({ error: NOT_CONFIRMED }, { status: 400 });
  }

  // Human verification: checkbox clicked + mouse moved + verified before submit.
  if (
    body.human_verified !== true ||
    typeof body.mouse_events !== "number" ||
    body.mouse_events < MIN_MOUSE_EVENTS ||
    typeof body.verified_at_ms !== "number" ||
    body.verified_at_ms <= 0
  ) {
    console.error(`[${ROUTE_VERSION}] REJECTED human verification missing or invalid`, {
      human_verified: body.human_verified,
      mouse_events: body.mouse_events,
      verified_at_ms: body.verified_at_ms,
    });
    return NextResponse.json({ error: NOT_CONFIRMED }, { status: 400 });
  }

  // Sanity: verification must happen before submission (verified_at_ms is a wall-clock
  // value, so we can't compare across requests, but we can require it falls within
  // the form_duration window).
  if (typeof body.form_duration_ms === "number") {
    const submittedAt = Date.now();
    const verifiedAgo = submittedAt - body.verified_at_ms;
    if (verifiedAgo < -CLOCK_TOLERANCE_MS || verifiedAgo > body.form_duration_ms + CLOCK_TOLERANCE_MS) {
      console.error(`[${ROUTE_VERSION}] REJECTED verification timestamp out of window (${verifiedAgo}ms)`);
      return NextResponse.json({ error: NOT_CONFIRMED }, { status: 400 });
    }
  }

  const apiKey = process.env.GHL_API_KEY;
  const locationId = process.env.GHL_LOCATION_ID;

  if (!apiKey || !locationId) {
    console.error(`[${ROUTE_VERSION}] GHL credentials not configured, submission NOT saved`);
    return NextResponse.json({ error: "We could not save your request. Please call (609) 712-2474." }, { status: 503 });
  }

  // ── Build GHL contact payload ───────────────────────────────────────────────
  const customFields: Array<{ id: string; field_value: string }> = [];

  if (body.project_type && process.env.GHL_FIELD_PROJECT_TYPE) {
    customFields.push({ id: process.env.GHL_FIELD_PROJECT_TYPE, field_value: body.project_type });
  }
  if (body.project_address && process.env.GHL_FIELD_PROJECT_ADDRESS) {
    customFields.push({ id: process.env.GHL_FIELD_PROJECT_ADDRESS, field_value: body.project_address });
  }
  if (body.timeline && process.env.GHL_FIELD_TIMELINE) {
    customFields.push({ id: process.env.GHL_FIELD_TIMELINE, field_value: body.timeline });
  }
  if (body.message && process.env.GHL_FIELD_PROJECT_NOTES) {
    customFields.push({ id: process.env.GHL_FIELD_PROJECT_NOTES, field_value: body.message });
  }

  const sourceLabel = body.source ?? "mhgcon.com Contact Form";
  if (process.env.GHL_FIELD_LEAD_SOURCE) {
    customFields.push({ id: process.env.GHL_FIELD_LEAD_SOURCE, field_value: sourceLabel });
  }

  // Vendor pitches are still saved (tagged spam-suspected) but get no opportunity and no alert.
  const pitchReason = vendorPitchReason(body);
  if (pitchReason) console.warn(`[${ROUTE_VERSION}] vendor pitch suspected, saved tagged spam-suspected: ${pitchReason}`);

  const ghlPayload: Record<string, unknown> = {
    firstName: first_name,
    ...(last_name ? { lastName: last_name } : {}),
    email,
    phone: normalizePhone(phone),
    locationId,
    source: sourceLabel,
    tags: pitchReason ? [...buildTags(body.project_type), "spam-suspected"] : buildTags(body.project_type),
    customFields,
  };

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    Version: GHL_API_VERSION,
  };

  // ── Step 1: Save the contact in GHL ─────────────────────────────────────────
  // Real leads upsert (creates or updates if duplicate). A suspected pitch is created, never upserted:
  // an upsert would replace the tags on a real contact that shares the phone or email.
  const saveEndpoint = pitchReason ? CREATE_ENDPOINT : UPSERT_ENDPOINT;
  let contactId: string;
  try {
    console.log(`[${ROUTE_VERSION}] GHL ${pitchReason ? "create" : "upsert"} → ${saveEndpoint} for ${first_name} ${last_name} (phone: ${normalizePhone(phone)}, email: ${email})`);

    const res = await fetch(saveEndpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(ghlPayload),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      console.error(`[${ROUTE_VERSION}] GHL upsert error ${res.status}:`, JSON.stringify(data));
      return NextResponse.json(
        { error: "CRM submission failed. Please call us directly." },
        { status: 502 }
      );
    }

    contactId = data?.contact?.id;
    const isNew = data?.new === true;
    console.log(`[${ROUTE_VERSION}] GHL contact ${isNew ? "created" : "updated"}: ${contactId} - ${first_name} ${last_name}`);
  } catch (err) {
    console.error(`[${ROUTE_VERSION}] GHL contact upsert failed:`, err);
    return NextResponse.json({ error: "Server error." }, { status: 500 });
  }

  // ── Step 2: Create opportunity in pipeline at "New Lead" stage ──────────────
  const pipelineId = process.env.GHL_PIPELINE_ID;
  const stageId = process.env.GHL_STAGE_NEW_LEAD_ID;

  if (pipelineId && stageId && contactId && !pitchReason) {
    try {
      const oppName = `${[first_name, last_name].filter(Boolean).join(" ")}${body.project_type ? ` - ${body.project_type}` : ""}`;
      const oppRes = await fetch(`${GHL_API_BASE}/opportunities/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          pipelineId,
          pipelineStageId: stageId,
          locationId,
          contactId,
          name: oppName,
          status: "open",
          source: sourceLabel,
        }),
      });

      if (!oppRes.ok) {
        const errText = await oppRes.text();
        console.error(`[${ROUTE_VERSION}] GHL opportunity error ${oppRes.status}:`, errText);
      } else {
        const oppData = await oppRes.json();
        console.log(`[${ROUTE_VERSION}] GHL opportunity created: ${oppData?.opportunity?.id}`);
      }
    } catch (err) {
      console.error(`[${ROUTE_VERSION}] GHL opportunity creation failed:`, err);
    }
  }

  // ── Step 3: Fire n8n notification webhook ──────────────────────────────────
  // Must be awaited. Vercel's serverless runtime terminates the lambda after the
  // response returns, which kills any unawaited promises before they reach n8n.
  const n8nWebhook = process.env.N8N_WEBHOOK_NEW_LEAD;
  if (pitchReason) {
    console.log(`[${ROUTE_VERSION}] n8n notification skipped (vendor pitch)`);
  } else if (n8nWebhook) {
    try {
      const n8nRes = await fetch(n8nWebhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, contactId }),
      });
      if (!n8nRes.ok) {
        console.error(`[${ROUTE_VERSION}] n8n webhook returned ${n8nRes.status}`);
      } else {
        console.log(`[${ROUTE_VERSION}] n8n webhook fired successfully`);
      }
    } catch (err) {
      console.error(`[${ROUTE_VERSION}] n8n webhook failed:`, err);
    }
  } else {
    console.warn(`[${ROUTE_VERSION}] N8N_WEBHOOK_NEW_LEAD not set, skipping notification`);
  }

  return NextResponse.json({ success: true, contactId });
}
