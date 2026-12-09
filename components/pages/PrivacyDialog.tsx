"use client";

import { useId, useRef } from "react";
import { getPages, type Locale } from "@/content/i18n";
import { PrivacyNotice } from "./PrivacyNotice";
import s from "./PrivacyDialog.module.css";

export function PrivacyDialog({ locale }: { locale: Locale }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const { title, intro, sections } = getPages(locale).privacyPage;
  const heading = title.join(" ");

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={s.trigger}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {heading}
      </button>
      <dialog
        ref={dialog}
        className={s.dialog}
        aria-labelledby={titleId}
        onClose={() => trigger.current?.focus({ preventScroll: true })}
      >
        <header className={s.header}>
          <h2 id={titleId}>{heading}</h2>
          <button type="button" className={s.close} onClick={() => dialog.current?.close()}>
            {locale === "fr" ? "Fermer" : "Close"}
          </button>
        </header>
        <div className={s.content}>
          <p>{intro}</p>
          {sections.map((section) => (
            <section key={section.id}>
              <h3>{section.title}</h3>
              {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {section.id === (locale === "fr" ? "destinataires" : "recipients") && <PrivacyNotice locale={locale} />}
              {"bullets" in section && section.bullets && <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}
            </section>
          ))}
        </div>
      </dialog>
    </>
  );
}
