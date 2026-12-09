import { createHash } from "node:crypto";
import { sendLocalQuote } from "@/lib/quote-mail";
import { cardMaterials, cardModels, cardOptions, contactAction, deployments, isChoice, managementSolutions, quoteAction, quoteEmail, requestTypes } from "@/lib/card-quote";

const maxBodyBytes = 20_000;
const models = { basic: "Basique", premium: "Premium", vip: "VIP", executive: "Collection Dirigeants", team: "Collection Équipes" };
const materials = { aluminium: "Aluminium", titanium: "Titane", wood: "Bois", other: "Autre" };
const solutions = { senou: "Plateforme propriétaire SENOU", custom: "Plateforme sur mesure" };
const options = { branding: "Logo et charte graphique", profiles: "Profils individuels", qr: "QR code personnalisé", sleeve: "Étui transparent", leatherSleeve: "Porte-carte en cuir", shieldSleeve: "Étui anti-lecture RFID/NFC", flapSleeve: "Étui à rabat aimanté", presentationBox: "Coffret de présentation", samples: "Échantillon demandé", training: "Formation des administrateurs", maintenance: "Maintenance sur demande" };
const requestLabels = { personal: "Particulier", organisation: "Organisation", tender: "Appel d’offres" };
const deploymentLabels = { hosted: "Hébergée par SENOU SOLUTION", onPremise: "Sur les serveurs du client", undecided: "À définir" };
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

function failure(error: string, status: number) {
  return Response.json({ error }, { status });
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
  const contact = data.kind === "contact";
  const contactSubject = field("subject");
  const message = field("message");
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
  const requestType = field("requestType");
  const specs = field("specs");
  const deployment = field("deployment");
  const tenderReference = field("tenderReference");
  const tenderDeadline = field("tenderDeadline");
  const deadline = field("deadline");
  const token = field("token");
  const requestId = field("requestId");
  const rawOptions: unknown[] | null = Array.isArray(data.options) ? data.options : null;
  const legacyManagement = legacyModel === "management-only" || Boolean(legacyModel && rawOptions?.includes("management"));
  const selectedOptions = legacyManagement ? rawOptions?.filter((option) => option !== "management") : rawOptions;
  const needsAdvice = legacyModel === "undecided";
  const solution = isChoice(managementSolutions, preferredSolution) ? preferredSolution : null;

  if (!name || name.length > 120 || company.length > 160 || email.length > 254
    || !/^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]+$/.test(email)
    || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(requestId)) {
    return failure("invalid", 400);
  }

  if (contact && (!contactSubject || contactSubject.length > 120 || message.length < 10 || message.length > 4000)) {
    return failure("invalid", 400);
  }
  if (!contact && (
    phone.length > 40 || details.length > 2000
    || !selectedModels || selectedModels.length > cardModels.length
    || !selectedModels.every((model) => isChoice(cardModels, model))
    || (!selectedModels.length && !solution && !legacyManagement && !needsAdvice)
    || ((selectedModels.length || needsAdvice) && !/^[1-9]\d{0,4}$/.test(quantity))
    || (preferredSolution && !solution)
    || !selectedOptions || selectedOptions.length > cardOptions.length
    || !selectedOptions.every((option) => isChoice(cardOptions, option) || option === "accessories")
    || (requestType && !isChoice(requestTypes, requestType))
    || (deployment && !isChoice(deployments, deployment))
    || specs.length > 1000 || tenderReference.length > 160
    || (tenderDeadline && !isoDate.test(tenderDeadline)) || (deadline && !isoDate.test(deadline))
  )) {
    return failure("invalid", 400);
  }
  const vipMaterial = selectedModels?.includes("vip") && isChoice(cardMaterials, material) ? material : null;
  if (vipMaterial === "other" && (!customMaterial || customMaterial.length > 120)) {
    return failure("invalid", 400);
  }
  if (!token || token.length > 2048) return failure("captcha", 403);

  const { TURNSTILE_SECRET_KEY, TURNSTILE_ALLOWED_HOSTNAMES, RESEND_API_KEY, QUOTE_EMAIL_FROM, QUOTE_EMAIL_TRANSPORT } = process.env;
  const localMail = QUOTE_EMAIL_TRANSPORT === "sendmail";
  const hostnames = TURNSTILE_ALLOWED_HOSTNAMES?.split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);
  if (!TURNSTILE_SECRET_KEY || !hostnames?.length || (!localMail && !RESEND_API_KEY) || !QUOTE_EMAIL_FROM
    || (localMail && !/^[a-z0-9][a-z0-9._+\-]*@senousolutions\.com$/i.test(QUOTE_EMAIL_FROM))) {
    return failure("unavailable", 503);
  }

  const language = data.locale === "en" ? "EN" : "FR";
  const contactText = [
    `Langue : ${language}`,
    `Nom : ${name}`,
    `Entreprise : ${company || "—"}`,
    `E-mail : ${email}`,
    `Sujet : ${contactSubject}`,
    "",
    message,
  ].join("\n");
  const text = contact ? contactText : [
    `Langue : ${language}`,
    isChoice(requestTypes, requestType) && `Type de demande : ${requestLabels[requestType]}`,
    requestType === "tender" && tenderReference && `Appel d’offres : ${tenderReference}`,
    requestType === "tender" && tenderDeadline && `Date limite de dépôt : ${tenderDeadline}`,
    `Nom : ${name}`,
    `Entreprise : ${company || "—"}`,
    `E-mail : ${email}`,
    `Téléphone : ${phone || "—"}`,
    Boolean(selectedModels?.length) && `Modèles : ${cardModels.filter((model) => selectedModels?.includes(model)).map((model) => models[model]).join(", ")}`,
    needsAdvice && "Modèles : À conseiller",
    (Boolean(selectedModels?.length) || needsAdvice) && `Quantité totale : ${quantity}`,
    vipMaterial && `Matière : ${vipMaterial === "other" ? customMaterial : materials[vipMaterial]}`,
    specs && `Spécifications : ${specs}`,
    `Options : ${[...cardOptions.filter((option) => selectedOptions?.includes(option)).map((option) => options[option]), ...(selectedOptions?.includes("accessories") ? ["Étuis et coffrets"] : [])].join(", ") || "—"}`,
    (solution || legacyManagement) && `Plateforme de gestion : ${solution ? solutions[solution] : "À définir"}`,
    solution && isChoice(deployments, deployment) && `Déploiement : ${deploymentLabels[deployment]}`,
    deadline && `Date souhaitée : ${deadline}`,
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
    if (result.success !== true || result.action !== (contact ? contactAction : quoteAction)
      || typeof result.hostname !== "string" || !hostnames.includes(result.hostname.toLowerCase())) {
      return failure("captcha", 403);
    }

    const subject = contact ? `Message du site – Contact (${language})` : `Demande de devis – Cartes digitales (${language})`;
    if (localMail) {
      if (!await sendLocalQuote(QUOTE_EMAIL_FROM, email, subject, text)) {
        console.error("Card quote delivery via sendmail failed");
        return failure("unavailable", 503);
      }
      return Response.json({ ok: true });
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
        subject,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!delivery.ok) {
      console.error("Card quote delivery failed", delivery.status);
      return failure("unavailable", 503);
    }
    return Response.json({ ok: true });
  } catch {
    return failure("unavailable", 503);
  }
}
