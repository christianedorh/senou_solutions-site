import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { cardMaterials, cardModels, cardOptions, isChoice, managementSolutions, quoteAction, quoteEmail } from "@/lib/card-quote";

const maxBodyBytes = 20_000;
const models = { basic: "Basique", premium: "Premium", vip: "VIP" };
const materials = { aluminium: "Aluminium", titanium: "Titane", wood: "Bois", other: "Autre" };
const solutions = { senou: "Plateforme propriétaire SENOU", custom: "Plateforme sur mesure" };
const options = { branding: "Logo et charte graphique", profiles: "Profils individuels", qr: "QR code personnalisé", maintenance: "Maintenance sur demande" };

function failure(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

async function readPayload(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
    const data: unknown = JSON.parse(body + decoder.decode());
    return data && typeof data === "object" && !Array.isArray(data)
      ? data as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return failure("invalid", 415);
  }

  const data = await readPayload(request);
  if (!data) return failure("invalid", 400);

  const field = (name: string) => typeof data[name] === "string" ? data[name].trim() : "";
  const name = field("name");
  const company = field("company");
  const email = field("email");
  const phone = field("phone");
  const quantity = field("quantity");
  // Older page versions sent one model and a management option.
  const legacyModel = data.models === undefined ? field("model") : "";
  const selectedModels: unknown[] | null = Array.isArray(data.models) ? data.models
    : data.models === undefined ? (isChoice(cardModels, legacyModel) ? [legacyModel] : []) : null;
  const material = field("material");
  const customMaterial = field("customMaterial");
  const details = field("details");
  const preferredSolution = field("managementSolution");
  const token = field("token");
  const requestId = field("requestId");
  const rawOptions: unknown[] | null = Array.isArray(data.options) ? data.options : null;
  const legacyManagement = legacyModel === "management-only" || Boolean(legacyModel && rawOptions?.includes("management"));
  const selectedOptions = legacyManagement ? rawOptions?.filter((option) => option !== "management") : rawOptions;
  const needsAdvice = legacyModel === "undecided";
  const solution = isChoice(managementSolutions, preferredSolution) ? preferredSolution : null;

  if (!name || name.length > 120 || company.length > 160 || email.length > 254
    || !/^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]+$/.test(email)
    || phone.length > 40 || details.length > 2000
    || !selectedModels || selectedModels.length > cardModels.length
    || !selectedModels.every((model) => isChoice(cardModels, model))
    || (!selectedModels.length && !solution && !legacyManagement && !needsAdvice)
    || ((selectedModels.length || needsAdvice) && !/^[1-9]\d{0,4}$/.test(quantity))
    || (preferredSolution && !solution)
    || !selectedOptions || selectedOptions.length > cardOptions.length
    || !selectedOptions.every((option) => isChoice(cardOptions, option))
    || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(requestId)) {
    return failure("invalid", 400);
  }

  const vipMaterial = selectedModels.includes("vip") && isChoice(cardMaterials, material) ? material : null;
  if (vipMaterial === "other" && (!customMaterial || customMaterial.length > 120)) {
    return failure("invalid", 400);
  }
  if (!token || token.length > 2048) return failure("captcha", 403);

  const { TURNSTILE_SECRET_KEY, TURNSTILE_ALLOWED_HOSTNAMES, RESEND_API_KEY, QUOTE_EMAIL_FROM } = process.env;
  const hostnames = TURNSTILE_ALLOWED_HOSTNAMES?.split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);
  if (!TURNSTILE_SECRET_KEY || !hostnames?.length || !RESEND_API_KEY || !QUOTE_EMAIL_FROM) {
    return failure("unavailable", 503);
  }

  const language = data.locale === "en" ? "EN" : "FR";
  const text = [
    `Langue : ${language}`,
    `Nom : ${name}`,
    `Entreprise : ${company || "—"}`,
    `E-mail : ${email}`,
    `Téléphone : ${phone || "—"}`,
    selectedModels.length > 0 && `Modèles : ${cardModels.filter((model) => selectedModels.includes(model)).map((model) => models[model]).join(", ")}`,
    needsAdvice && "Modèles : À conseiller",
    (selectedModels.length > 0 || needsAdvice) && `Quantité totale : ${quantity}`,
    vipMaterial && `Matière : ${vipMaterial === "other" ? customMaterial : materials[vipMaterial]}`,
    `Options : ${cardOptions.filter((option) => selectedOptions.includes(option)).map((option) => options[option]).join(", ") || "—"}`,
    (solution || legacyManagement) && `Plateforme de gestion : ${solution ? solutions[solution] : "À définir"}`,
    details && `Projet :\n${details}`,
  ].filter(Boolean).join("\n");
  const idempotency = createHash("sha256").update(requestId).update(text).digest("hex");

  try {
    const verification = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: TURNSTILE_SECRET_KEY, response: token }),
      signal: AbortSignal.timeout(6000),
    });
    if (!verification.ok) return failure("unavailable", 503);
    const result = await verification.json();
    if (result.success !== true || result.action !== quoteAction
      || typeof result.hostname !== "string" || !hostnames.includes(result.hostname.toLowerCase())) {
      return failure("captcha", 403);
    }

    const delivery = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `card-quote/${idempotency}`,
      },
      body: JSON.stringify({
        from: QUOTE_EMAIL_FROM,
        to: [quoteEmail],
        reply_to: email,
        subject: `Demande de devis – Cartes digitales (${language})`,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!delivery.ok) {
      console.error("Card quote delivery failed", delivery.status);
      return failure("unavailable", 503);
    }
    return NextResponse.json({ ok: true });
  } catch {
    return failure("unavailable", 503);
  }
}
