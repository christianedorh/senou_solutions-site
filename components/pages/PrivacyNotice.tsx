import type { Locale } from "@/content/i18n";

export function PrivacyNotice({ locale }: { locale: Locale }) {
  const french = locale === "fr";
  return (
    <p>
      {french
        ? "Les formulaires de contact et de devis utilisent Cloudflare Turnstile pour détecter les envois automatisés. Les demandes validées sont transmises à notre équipe par le service de messagerie du site."
        : "The contact and quote forms use Cloudflare Turnstile to detect automated submissions. Verified requests are emailed to our team through the website’s email service."}{" "}
      <a href="https://www.cloudflare.com/en-gb/turnstile-privacy-policy/" target="_blank" rel="noopener noreferrer">
        {french ? "Notice de confidentialité de Cloudflare Turnstile" : "Cloudflare Turnstile Privacy Addendum"}
      </a>.
    </p>
  );
}
