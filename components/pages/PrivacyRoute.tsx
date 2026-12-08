"use client";
import { useI18n } from "@/components/providers/I18n";
import { PageShell } from "@/components/layout/PageShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { LegalDocument } from "@/components/pages/LegalDocument";

export function PrivacyRoute() {
  const { p: { privacyPage }, locale } = useI18n();
  const fraudNotice = locale === "fr" ? {
    text: "Le formulaire de devis utilise Cloudflare Turnstile pour détecter les envois automatisés. Les demandes validées sont transmises à notre équipe par Resend.",
    link: "Notice de confidentialité de Cloudflare Turnstile",
  } : {
    text: "The quote form uses Cloudflare Turnstile to detect automated submissions. Verified requests are emailed to our team through Resend.",
    link: "Cloudflare Turnstile Privacy Addendum",
  };
  return (
    <PageShell>
      <PageHeader pill={privacyPage.pill} title={privacyPage.title} intro={privacyPage.intro} tone="paper" />
      <LegalDocument
        sections={privacyPage.sections}
        updated={privacyPage.updated}
        sectionNotes={{ [locale === "fr" ? "destinataires" : "recipients"]: (
          <p>
            {fraudNotice.text}{" "}
            <a href="https://www.cloudflare.com/turnstile-privacy-policy/">{fraudNotice.link}</a>.
          </p>
        ) }}
      />
    </PageShell>
  );
}
