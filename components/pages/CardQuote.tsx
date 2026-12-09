"use client";

import Script from "next/script";
import { CheckCircle } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Locale } from "@/content/i18n";
import { PrivacyDialog } from "./PrivacyDialog";
import { cardMaterials, cardModels, cardOptions, deployments, isChoice, managementSolutions, platformOptions, quoteAction, quoteEmail, requestTypes } from "@/lib/card-quote";
import { verifyVisitor } from "@/lib/turnstile-client";
import { cardQuoteContent } from "./card-quote-content";
import s from "./DigitalCardsRoute.module.css";

const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
type Model = (typeof cardModels)[number];
type Solution = (typeof managementSolutions)[number];
type RequestType = (typeof requestTypes)[number];
const isPlatformOption = (option: string) => (platformOptions as readonly string[]).includes(option);
const isSleeve = (option: string) => option === "sleeve" || option === "shieldSleeve" || option === "presentationBox";
type Status = "idle" | "verifying" | "sending" | "sent" | "selection" | "invalid" | "captcha" | "unavailable";

function RequiredMark() {
  return <span className={s.requiredMark} aria-hidden="true"> *</span>;
}
export function CardQuote({ locale }: { locale: Locale }) {
  const copy = cardQuoteContent[locale];
  const [models, setModels] = useState<Model[]>([]);
  const [solution, setSolution] = useState<Solution | "">("");
  const [material, setMaterial] = useState("");
  const [requestType, setRequestType] = useState<RequestType | "">("");
  const [sample, setSample] = useState(false);
  const [sleeves, setSleeves] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [scriptFailed, setScriptFailed] = useState(false);
  const [draft, setDraft] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const modelGroup = useRef<HTMLFieldSetElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);
  const requestId = useRef<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const chosen = params.get("carte");
    const type = params.get("type");
    if (isChoice(requestTypes, type)) setRequestType(type);
    if (params.get("options") === "samples") setSample(true);
    if (params.get("options") === "etuis") setSleeves(true);
    if (chosen === "organisation") setRequestType("organisation");
    if (isChoice(cardModels, chosen)) {
      setModels([chosen]);
      if (chosen === "executive" || chosen === "team") setRequestType("organisation");
    }
    else if (window.location.hash === "#materiaux") setModels(["vip"]);
  }, []);

  const pending = status === "verifying" || status === "sending";
  const hasCards = models.length > 0;
  const hasVip = models.includes("vip");
  const isTender = requestType === "tender";
  const manualOnly = !sitekey || scriptFailed;

  function prepareEmail(values: FormData) {
    const field = (key: string) => String(values.get(key) ?? "").trim();
    const selectedOptions = cardOptions.filter((option) => values.getAll("options").includes(option));
    const selectedMaterial = hasVip && isChoice(cardMaterials, material) ? material : null;
    const deployment = field("deployment");
    setDraft([
      requestType && `${copy.requestType} — ${copy.requestTypes[requestType]}`,
      isTender && field("tenderReference") && `${copy.tenderReference} — ${field("tenderReference")}`,
      isTender && field("tenderDeadline") && `${copy.tenderDeadline} — ${field("tenderDeadline")}`,
      `${copy.name} — ${field("name")}`,
      field("company") && `${copy.company} — ${field("company")}`,
      `${copy.email} — ${field("email")}`,
      field("phone") && `${copy.phone} — ${field("phone")}`,
      hasCards && `${copy.model} — ${cardModels.filter((model) => models.includes(model)).map((model) => copy.models[model]).join(", ")}`,
      hasCards && `${copy.quantity} — ${field("quantity")}`,
      selectedMaterial && `${copy.material} — ${selectedMaterial === "other" ? field("customMaterial") : copy.materials[selectedMaterial]}`,
      hasCards && field("specs") && `${copy.specs} — ${field("specs")}`,
      solution && `${copy.solution} — ${copy.solutions[solution]}`,
      solution && isChoice(deployments, deployment) && `${copy.deployment} — ${copy.deployments[deployment]}`,
      !isTender && field("deadline") && `${copy.deadline} — ${field("deadline")}`,
      selectedOptions.map((option) => copy.options[option]).join(", "),
      field("details"),
    ].filter(Boolean).join("\n"));
    setCopyStatus("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    const form = event.currentTarget;
    const values = new FormData(form);
    if (!hasCards && !solution) {
      setStatus("selection");
      modelGroup.current?.querySelector("input")?.focus();
      return;
    }

    if (manualOnly || (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "email") {
      setStatus("idle");
      prepareEmail(values);
      return;
    }

    if (!sitekey || !container.current) {
      setStatus("captcha");
      prepareEmail(values);
      return;
    }

    inFlight.current = true;
    setStatus("verifying");

    try {
      const token = await verifyVisitor(container.current, sitekey, locale, quoteAction).catch(() => null);
      if (!token) {
        setStatus("captcha");
        prepareEmail(values);
        return;
      }

      setStatus("sending");
      requestId.current ??= crypto.randomUUID();
      const response = await fetch(process.env.NEXT_PUBLIC_FORM_ENDPOINT || "/api/card-quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(values),
          models,
          options: values.getAll("options"),
          locale,
          token,
          requestId: requestId.current,
        }),
        signal: AbortSignal.timeout(18_000),
      });
      const result = await response.json();
      if (response.ok && result.ok === true) {
        form.reset();
        setModels([]);
        setSolution("");
        setMaterial("");
        setRequestType("");
        setSample(false);
        setSleeves(false);
        setDraft("");
        requestId.current = null;
        setStatus("sent");
      } else {
        setStatus(result.error === "invalid" || result.error === "captcha" ? result.error : "unavailable");
        if (result.error !== "invalid") prepareEmail(values);
      }
    } catch {
      setStatus("unavailable");
      prepareEmail(values);
    } finally {
      inFlight.current = false;
    }
  }

  const mailSubject = `mailto:${quoteEmail}?subject=${encodeURIComponent(copy.draftSubject)}`;
  const emailBody = new TextDecoder().decode(new TextEncoder().encode(draft));
  const mailWithDraft = `${mailSubject}&body=${encodeURIComponent(emailBody)}`;
  const mailLink = mailWithDraft.length <= 7500 ? mailWithDraft : mailSubject;
  return (
    <section className={s.quote} id="devis" aria-labelledby="quote-title">
      <div className={s.quoteIntro} id="materiaux">
        <h2 className="h2" id="quote-title">{copy.title}</h2>
        <p>{copy.intro}</p>
      </div>
      {sitekey && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onError={() => setScriptFailed(true)}
        />
      )}
      <form className={s.form} method="post" action="/api/card-quotes" onSubmit={submit} onChange={() => {
        if (draft) setDraft("");
        if (status === "sent" || status === "selection") setStatus("idle");
      }}>
        <noscript><p>{copy.noscript} <a href={mailSubject}>{quoteEmail}</a></p></noscript>
        <p className={s.required}>{copy.required}</p>
        <fieldset className={s.fields} disabled={pending} aria-label={copy.title}>
          <fieldset className={`${s.options} ${s.segmented}`}>
            <legend>{copy.requestType}</legend>
            {requestTypes.map((type) => (
              <label key={type}>
                <input type="radio" name="requestType" value={type} checked={requestType === type} onChange={() => setRequestType(type)} />
                {copy.requestTypes[type]}
              </label>
            ))}
          </fieldset>
          {isTender && (
            <>
              <label>{copy.tenderReference}<input name="tenderReference" maxLength={160} /></label>
              <label>{copy.tenderDeadline}<input name="tenderDeadline" type="date" /></label>
              <p className={s.fieldHint}>{copy.tenderHint} <a href={mailSubject}>{quoteEmail}</a>.</p>
            </>
          )}
          <label><span>{copy.name}<RequiredMark /></span><input name="name" autoComplete="name" maxLength={120} required /></label>
          <label>{copy.company}<input name="company" autoComplete="organization" maxLength={160} /></label>
          <label><span>{copy.email}<RequiredMark /></span><input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          <label>{copy.phone}<input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
          <fieldset className={s.options} ref={modelGroup} aria-describedby={status === "selection" ? "quote-selection-error" : undefined}>
            <legend>{copy.model}{!solution && <RequiredMark />}</legend>
            {cardModels.map((model) => (
              <label key={model}>
                <input
                  type="checkbox"
                  name="models"
                  value={model}
                  checked={models.includes(model)}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setModels((current) => checked ? [...current, model] : current.filter((choice) => choice !== model));
                  }}
                />
                {copy.models[model]}
              </label>
            ))}
          </fieldset>
          <label className={s.detailsField} id="plateforme">
            {copy.solution}
            <select name="managementSolution" value={solution} onChange={(event) => {
              const choice = event.target.value;
              setSolution(isChoice(managementSolutions, choice) ? choice : "");
            }}>
              <option value="">{copy.solutionDefault}</option>
              {managementSolutions.map((choice) => <option key={choice} value={choice}>{copy.solutions[choice]}</option>)}
            </select>
          </label>
          {hasCards && (
            <label><span>{copy.quantity}<RequiredMark /></span><input name="quantity" type="number" min={1} max={99999} step={1} required /></label>
          )}
          {hasVip && (
            <label>
              {copy.material}
              <select name="material" value={material} onChange={(event) => setMaterial(event.target.value)}>
                <option value="">{copy.materialDefault}</option>
                {cardMaterials.map((choice) => <option key={choice} value={choice}>{copy.materials[choice]}</option>)}
              </select>
            </label>
          )}
          {hasVip && material === "other" && (
            <label><span>{copy.customMaterial}<RequiredMark /></span><input name="customMaterial" maxLength={120} required /></label>
          )}
          {hasCards && (
            <label className={s.detailsField}>{copy.specs}<textarea name="specs" rows={3} maxLength={1000} placeholder={copy.specsPlaceholder} /></label>
          )}
          {solution && (
            <label>
              {copy.deployment}
              <select name="deployment" defaultValue="">
                <option value="">{copy.deployments.undecided}</option>
                {deployments.filter((choice) => choice !== "undecided").map((choice) => <option key={choice} value={choice}>{copy.deployments[choice]}</option>)}
              </select>
            </label>
          )}
          {!isTender && (
            <label>{copy.deadline}<input name="deadline" type="date" /></label>
          )}
          {(hasCards || solution || sample || sleeves) && (
            <fieldset className={s.options}>
              <legend>{copy.optionsLabel}</legend>
              {cardOptions.filter((option) => isPlatformOption(option) ? Boolean(solution) : option === "samples" ? hasCards || sample : isSleeve(option) ? hasCards || sleeves : hasCards).map((option) => (
                <label key={option}>
                  {option === "samples"
                    ? <input type="checkbox" name="options" value={option} checked={sample} onChange={(event) => setSample(event.target.checked)} />
                    : isSleeve(option) && sleeves
                      ? <input type="checkbox" name="options" value={option} defaultChecked />
                      : <input type="checkbox" name="options" value={option} />}
                  {copy.options[option]}
                </label>
              ))}
            </fieldset>
          )}
          <label className={s.detailsField}>{copy.details}<textarea name="details" rows={4} maxLength={2000} /></label>
        </fieldset>
        <div ref={container} />
        <div className={s.formActions}>
          <button className={s.submit} type="submit" disabled={pending}>
            {pending ? copy[status] : manualOnly ? copy.prepare : copy.send}
          </button>
          {!draft && !pending && !manualOnly && (
            <button className={s.secondaryAction} type="submit" value="email">{copy.prepare}</button>
          )}
          <PrivacyDialog locale={locale} />
        </div>
        <div className={s.formStatus} role="status">
          {manualOnly && <p>{copy.manual}</p>}
          {status === "selection" ? <p id="quote-selection-error">{copy.selection}</p>
            : status === "sent" ? <p className={s.success}><CheckCircle size={20} weight="fill" aria-hidden="true" />{copy.sent}</p>
            : status !== "idle" && <p>{copy[status]}</p>}
          {draft && <p>{copy.draftTitle}</p>}
        </div>
        {draft && (
          <div className={s.draft}>
            <p>{copy.draftHint} <a href={mailSubject}>{quoteEmail}</a>.</p>
            <textarea aria-label={copy.draftTitle} readOnly rows={6} value={draft} />
            <div className={s.formActions}>
              <a href={mailLink}>{copy.openMail}</a>
              <button type="button" className={s.secondaryAction} onClick={async () => {
                try {
                  await navigator.clipboard.writeText(draft);
                  setCopyStatus(copy.copied);
                } catch {
                  setCopyStatus(copy.copyError);
                }
              }}>{copy.copyDraft}</button>
            </div>
            <p role="status">{copyStatus}</p>
          </div>
        )}
      </form>
    </section>
  );
}
