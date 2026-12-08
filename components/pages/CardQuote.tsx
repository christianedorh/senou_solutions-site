"use client";

import Script from "next/script";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { route, type Locale } from "@/content/i18n";
import { cardMaterials, cardModels, cardOptions, isChoice, managementSolutions, quoteAction } from "@/lib/card-quote";
import { cardQuoteContent } from "./card-quote-content";
import s from "./DigitalCardsRoute.module.css";

const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
type Model = (typeof cardModels)[number];
type Status = "idle" | "sending" | "sent" | "invalid" | "captcha" | "unavailable";
type Turnstile = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    action: string;
    language: Locale;
    execution: "execute";
    "response-field": false;
    callback: (token: string) => void;
    "error-callback": () => void;
    "expired-callback": () => void;
    "timeout-callback": () => void;
  }) => string;
  execute: (widget: string) => void;
  remove: (widget: string) => void;
};

function verifyVisitor(turnstile: Turnstile, container: HTMLElement, key: string, locale: Locale) {
  return new Promise<string>((resolve, reject) => {
    let widget: string | undefined;
    const finish = (token?: string) => {
      window.clearTimeout(timeout);
      if (widget !== undefined) turnstile.remove(widget);
      if (token) resolve(token);
      else reject(new Error("Turnstile verification failed"));
    };
    const timeout = window.setTimeout(finish, 20_000);

    try {
      widget = turnstile.render(container, {
        sitekey: key,
        action: quoteAction,
        language: locale,
        execution: "execute",
        "response-field": false,
        callback: finish,
        "error-callback": () => finish(),
        "expired-callback": () => finish(),
        "timeout-callback": () => finish(),
      });
      turnstile.execute(widget);
    } catch {
      finish();
    }
  });
}

export function CardQuote({ locale }: { locale: Locale }) {
  const copy = cardQuoteContent[locale];
  const [model, setModel] = useState<Model>("undecided");
  const [material, setMaterial] = useState("");
  const [management, setManagement] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [scriptFailed, setScriptFailed] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);
  const requestId = useRef<string | null>(null);

  useEffect(() => {
    const chosen = new URLSearchParams(window.location.search).get("carte");
    if (isChoice(cardModels, chosen)) setModel(chosen);
    else if (window.location.hash === "#materiaux") setModel("vip");
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !sitekey || !container.current) return;
    const turnstile = (window as Window & { turnstile?: Turnstile }).turnstile;
    if (!turnstile) {
      setStatus("captcha");
      return;
    }

    const form = event.currentTarget;
    const values = new FormData(form);
    inFlight.current = true;
    setStatus("sending");

    try {
      const token = await verifyVisitor(turnstile, container.current, sitekey, locale).catch(() => null);
      if (!token) {
        setStatus("captcha");
        return;
      }

      requestId.current ??= crypto.randomUUID();
      const response = await fetch("/api/card-quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(values),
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
        setModel("undecided");
        setMaterial("");
        setManagement(false);
        requestId.current = null;
        setStatus("sent");
      } else {
        setStatus(result.error === "invalid" || result.error === "captcha" ? result.error : "unavailable");
      }
    } catch {
      setStatus("unavailable");
    } finally {
      inFlight.current = false;
    }
  }

  const unavailable = !sitekey || scriptFailed;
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
      <form className={s.form} method="post" action="/api/card-quotes" onSubmit={submit}>
        <noscript><p>{copy.noscript}</p></noscript>
        <p className={s.required}>{copy.required}</p>
        <fieldset className={s.fields} disabled={status === "sending"} aria-label={copy.title}>
          <label>{copy.name}<input name="name" autoComplete="name" maxLength={120} required /></label>
          <label>{copy.company}<input name="company" autoComplete="organization" maxLength={160} /></label>
          <label>{copy.email}<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          <label>{copy.phone}<input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
          <label>
            {copy.model}
            <select name="model" value={model} onChange={(event) => {
              const value = event.target.value;
              if (isChoice(cardModels, value)) setModel(value);
            }}>
              {cardModels.map((choice) => <option key={choice} value={choice}>{copy.models[choice]}</option>)}
            </select>
          </label>
          {model !== "management-only" && (
            <label>{copy.quantity}<input name="quantity" type="number" min={1} max={99999} step={1} required /></label>
          )}
          {model === "vip" && (
            <label>
              {copy.material}
              <select name="material" value={material} onChange={(event) => setMaterial(event.target.value)}>
                <option value="">{copy.materialDefault}</option>
                {cardMaterials.map((choice) => <option key={choice} value={choice}>{copy.materials[choice]}</option>)}
              </select>
            </label>
          )}
          {model === "vip" && material === "other" && (
            <label>{copy.customMaterial}<input name="customMaterial" maxLength={120} required /></label>
          )}
          <fieldset className={s.options}>
            <legend>{copy.optionsLabel}</legend>
            {cardOptions.filter((option) => model !== "management-only" || option === "maintenance").map((option) => (
              <label key={option}>
                <input
                  type="checkbox"
                  name="options"
                  value={option}
                  checked={option === "management" ? management : undefined}
                  onChange={option === "management" ? (event) => setManagement(event.target.checked) : undefined}
                />
                {copy.options[option]}
              </label>
            ))}
          </fieldset>
          {(model === "management-only" || management) && (
            <label className={s.detailsField}>
              {copy.solution}
              <select name="managementSolution">
                <option value="">{copy.solutionDefault}</option>
                {managementSolutions.map((choice) => <option key={choice} value={choice}>{copy.solutions[choice]}</option>)}
              </select>
            </label>
          )}
          <label className={s.detailsField}>{copy.details}<textarea name="details" rows={4} maxLength={2000} /></label>
        </fieldset>
        <div ref={container} />
        <div className={s.formActions}>
          <button className={s.submit} type="submit" disabled={unavailable || status === "sending"}>
            {status === "sending" ? copy.sending : copy.send}
          </button>
          <a href={route("privacy", locale)}>{copy.privacy}</a>
        </div>
        <div className={s.formStatus} role="status">
          {unavailable || status === "unavailable" ? (
            <p>{copy.unavailable} <a href={route("contact", locale)}>{copy.fallback}</a></p>
          ) : status !== "idle" && status !== "sending" ? <p>{copy[status]}</p> : null}
        </div>
      </form>
    </section>
  );
}
