import Image from "next/image";
import { ContactlessPayment } from "@phosphor-icons/react/dist/ssr";
import type { Locale } from "@/content/i18n";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { digitalCardsContent } from "./digital-cards-content";
import { CardQuote } from "./CardQuote";
import s from "./DigitalCardsRoute.module.css";

const finishes = ["basic", "premium", "vip"] as const;
type Finish = (typeof finishes)[number];

function CardFront({ finish, label }: { finish: Finish; label: string }) {
  return (
    <div className={`${s.cardFace} ${s[finish]}`}>
      <Logo variant={finish === "premium" ? "dark" : "light"} />
      <strong>{label}</strong>
      <span className={s.nfc} aria-hidden="true"><ContactlessPayment size="1.15em" /></span>
    </div>
  );
}

export function DigitalCardsRoute({ locale }: { locale: Locale }) {
  const copy = digitalCardsContent[locale];
  const [basic, premium] = copy.cards;

  return (
    <PageShell>
      <div className={`container ${s.catalogue}`}>
        <section className={s.hero} aria-labelledby="cards-title">
          <div className={s.intro}>
            <p className="eyebrow">{copy.label}</p>
            <h1 className="display-l" id="cards-title">{copy.title[0]} <em>{copy.title[1]}</em></h1>
            <p className="body-l">{copy.intro}</p>
            <div className={s.actions}>
              <Button href="#devis">{copy.quote}</Button>
              <Button href="#gamme" variant="ghost">{copy.browse} ↓</Button>
            </div>
          </div>
          <div className={s.stage} aria-hidden="true">
            <CardFront finish="basic" label={basic.name} />
            <CardFront finish="premium" label={premium.name} />
          </div>
        </section>

        <section id="gamme" aria-labelledby="collection-title">
          <h2 className="h2" id="collection-title">{copy.collection}</h2>
          <div className={s.grid}>
            {copy.cards.map((card, index) => {
              const finish = finishes[index];
              return (
                <article className={s.offer} key={finish}>
                  <div className={s.duo}>
                    <figure>
                      <CardFront finish={finish} label={finish === "vip" ? "VIP" : card.name} />
                      <figcaption>{copy.faces[0]}</figcaption>
                    </figure>
                    <figure>
                      <div className={`${s.cardFace} ${s[finish]} ${s.back}`}>
                        <div>
                          <small>SENOU SOLUTIONS</small>
                          <b>{copy.profile}</b>
                          <small>senousolutions.com</small>
                        </div>
                        <Image src="/brand/cartes-digitales-qr.svg" alt={copy.qrAlt} width={74} height={74} />
                      </div>
                      <figcaption>{copy.faces[1]}</figcaption>
                    </figure>
                  </div>
                  <div className={s.details}>
                    <h3 className="h3">{card.name}</h3>
                    <p>{card.description}</p>
                    <strong className={s.price}>{card.price}</strong>
                    <p>{card.detail}</p>
                    <Button href={`?carte=${finish}#devis`} variant="navy">{card.action} →</Button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className={s.management} aria-labelledby="management-title">
          <div className={s.managementIntro}>
            <h2 className="h2" id="management-title">{copy.management.title}</h2>
            <p>{copy.management.intro}</p>
            <Button href="?carte=management-only#devis" variant="navy">{copy.management.action} →</Button>
          </div>
          <div className={s.managementOptions}>
            {copy.management.options.map(([title, description]) => (
              <div key={title}>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
            <p>{copy.management.maintenance}</p>
          </div>
        </section>

        <CardQuote locale={locale} />

        <section aria-labelledby="cards-how">
          <h2 className="h2" id="cards-how">{copy.how}</h2>
          <ol className={`${s.grid} ${s.steps}`}>
            {copy.steps.map(([title, description]) => (
              <li key={title}><h3>{title}</h3><p>{description}</p></li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="cards-uses">
          <h2 className="h2" id="cards-uses">{copy.usesTitle}</h2>
          <div className={s.grid}>
            {copy.uses.map(([title, description]) => (
              <article className={s.use} key={title}><h3>{title}</h3><p>{description}</p></article>
            ))}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
