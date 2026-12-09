import Image from "next/image";
import {
  ArrowsClockwise, ChartBar, CheckCircle, ClipboardText, Clock, Cloud, ContactlessPayment, Database, DeviceMobile,
  HardDrives, Leaf, LockKey, PaintBrush, ShieldCheck, UserCircle, WifiSlash, Wrench,
} from "@phosphor-icons/react/dist/ssr";
import type { Locale } from "@/content/i18n";
import { PageShell } from "@/components/layout/PageShell";
import { Accordion } from "@/components/ui/Accordion";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { digitalCardsContent } from "./digital-cards-content";
import { CardQuote } from "./CardQuote";
import s from "./DigitalCardsRoute.module.css";

const finishes = ["basic", "premium", "vip"] as const;
type Finish = (typeof finishes)[number];

const proofIcons = [DeviceMobile, ContactlessPayment, WifiSlash, Database];
const benefitIcons = [ArrowsClockwise, LockKey, PaintBrush, Leaf];
const featureIcons = [UserCircle, ContactlessPayment, ShieldCheck, ClipboardText];
const deploymentIcons = [Cloud, HardDrives, Wrench];

function CardFront({ finish, label }: { finish: Finish; label: string }) {
  return (
    <div className={`${s.cardFace} ${s[finish]}`}>
      <Logo variant={finish === "premium" ? "dark" : "light"} />
      <strong>{label}</strong>
      <span className={s.nfc} aria-hidden="true"><ContactlessPayment size="1.15em" /></span>
    </div>
  );
}

function MiniCard({ tone, logo, name }: { tone: "white" | "navy"; logo: string; name: string }) {
  return (
    <div className={`${s.mockCard} ${tone === "navy" ? s.mockNavy : s.mockWhite}`}>
      <small>{logo}</small>
      <b>{name}</b>
    </div>
  );
}

function SleeveMock({ kind, color, logo, name, shield }: { kind: string; color: string; logo: string; name: string; shield: string }) {
  if (kind === "clear") {
    return (
      <div className={s.mockClear}>
        <MiniCard tone="navy" logo={logo} name={name} />
        <span className={s.clearShell} style={{ background: color }} />
        <span className={s.notchTop} />
      </div>
    );
  }
  if (kind === "flap") {
    return (
      <div className={s.mockFlap} style={{ background: color }}>
        <span className={s.flap} />
        <span className={s.magnet} />
        <em>{logo}</em>
      </div>
    );
  }
  return (
    <div className={s.mockPocket}>
      <MiniCard tone={kind === "shield" ? "navy" : "white"} logo={logo} name={name} />
      <div className={`${s.pocket} ${kind === "leather" ? s.leather : s.metal}`} style={{ background: color }}>
        {kind === "leather" && <span className={s.notchPocket} />}
        <em>{logo}</em>
        {kind === "shield" && <small><ShieldCheck size={13} weight="bold" aria-hidden="true" />{shield}</small>}
      </div>
    </div>
  );
}

function BoxMock({ kind, logo, name }: { kind: string; logo: string; name: string }) {
  if (kind === "lid") {
    return (
      <div className={s.mockLid}>
        <div className={s.lid}><em>{logo}</em><span /></div>
        <div className={s.base}><MiniCard tone="white" logo={logo} name={name} /></div>
      </div>
    );
  }
  return (
    <div className={s.mockDrawer}>
      <div className={s.drawer}><MiniCard tone="navy" logo={logo} name={name} /></div>
      <div className={s.drawerShell}><em>{logo}</em></div>
    </div>
  );
}

export function DigitalCardsRoute({ locale }: { locale: Locale }) {
  const copy = digitalCardsContent[locale];
  const [basic, premium] = copy.cards;
  const org = copy.organisation;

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
              <Button href="?options=samples#devis" variant="ghost">{copy.sample}</Button>
            </div>
            <ul className={s.proof}>
              {copy.proof.map((item, index) => {
                const Icon = proofIcons[index];
                return <li key={item}><Icon size={18} weight="bold" aria-hidden="true" />{item}</li>;
              })}
            </ul>
          </div>
          <div className={s.stage} aria-hidden="true">
            <CardFront finish="basic" label={basic.name} />
            <CardFront finish="premium" label={premium.name} />
          </div>
        </section>

        <nav className={s.jump} aria-label={copy.label}>
          {copy.jump.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
        </nav>

        <section aria-labelledby="cards-benefits">
          <h2 className="h2" id="cards-benefits">{copy.benefitsTitle}</h2>
          <div className={`${s.grid} ${s.four}`}>
            {copy.benefits.map(([title, description], index) => {
              const Icon = benefitIcons[index];
              return (
                <article className={s.tile} key={title}>
                  <span className={s.icon}><Icon size={22} weight="duotone" aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="cards-how">
          <h2 className="h2" id="cards-how">{copy.how}</h2>
          <ol className={`${s.grid} ${s.steps}`}>
            {copy.steps.map(([title, description]) => (
              <li key={title}><h3>{title}</h3><p>{description}</p></li>
            ))}
          </ol>
          <p className={s.note}><WifiSlash size={18} weight="bold" aria-hidden="true" />{copy.howNote}</p>
        </section>

        <section id="gamme" aria-labelledby="collection-title">
          <p className="eyebrow">{copy.collectionLabel}</p>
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

        <section id="organisation" className={`${s.band} on-dark`} aria-labelledby="org-title">
          <div className={s.bandIntro}>
            <p className="eyebrow">{org.label}</p>
            <h2 className="h2" id="org-title">{org.title}</h2>
            <p>{org.intro}</p>
            <Button href="?carte=organisation#devis">{org.action} →</Button>
          </div>
          <div className={s.bandBody}>
            <div className={s.collections}>
              {org.collections.map((item, index) => (
                <article key={item.name} className={index === 0 ? s.executive : s.team}>
                  <h3>{item.name}</h3>
                  <p>{item.text}</p>
                </article>
              ))}
            </div>
            <div className={s.design}>
              <h3>{org.designTitle}</h3>
              <ul className={s.checks}>
                {org.design.map((item) => <li key={item}><CheckCircle size={20} weight="fill" aria-hidden="true" />{item}</li>)}
              </ul>
            </div>
          </div>
        </section>

        <section className={s.specs} aria-labelledby="specs-title">
          <div className={s.specsIntro}>
            <h2 className="h2" id="specs-title">{copy.specs.title}</h2>
            <p>{copy.specs.intro}</p>
            <Button href="#devis" variant="ghost">{copy.quote}</Button>
          </div>
          <dl className={s.sheet}>
            {copy.specs.rows.map(([term, value]) => (
              <div key={term}><dt>{term}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </section>

        <section id="etuis" aria-labelledby="sleeves-title">
          <div className="section-head">
            <h2 className="h2" id="sleeves-title">{copy.accessories.title}</h2>
            <p>{copy.accessories.intro}</p>
          </div>
          <div className={s.sleeves}>
            {copy.accessories.items.map((item) => (
              <article className={s.sleeveCard} key={item.kind}>
                <div className={s.sleeveStage} aria-hidden="true">
                  <SleeveMock kind={item.kind} color={item.colors[0][1]} logo={copy.accessories.logo} name={copy.accessories.name} shield={copy.accessories.shield} />
                </div>
                <ul className={s.swatches} aria-label={copy.accessories.colorsLabel}>
                  {item.colors.map(([label, color]) => (
                    <li key={label}><span className={s.swatch} style={{ background: color }} aria-hidden="true" />{label}</li>
                  ))}
                </ul>
                <h3>{item.name}</h3>
                <p>{item.text}</p>
                <p className={s.finish}>{item.finish}</p>
              </article>
            ))}
          </div>
          <h3 className={s.boxesTitle}>{copy.accessories.boxesTitle}</h3>
          <div className={s.boxes}>
            {copy.accessories.boxes.map((box) => (
              <article className={s.sleeveCard} key={box.kind}>
                <div className={s.sleeveStage} aria-hidden="true">
                  <BoxMock kind={box.kind} logo={copy.accessories.logo} name={copy.accessories.name} />
                </div>
                <h3>{box.name}</h3>
                <p>{box.text}</p>
              </article>
            ))}
          </div>
          <div className={s.sleevesFoot}>
            <p className={s.muted}>{copy.accessories.note}</p>
            <Button href="?options=etuis#devis" variant="ghost">{copy.accessories.action}</Button>
          </div>
        </section>

        <section id="plateforme-gestion" aria-labelledby="platform-title">
          <div className="section-head">
            <p className="eyebrow">{copy.platform.label}</p>
            <h2 className="h2" id="platform-title">{copy.platform.title}</h2>
            <p>{copy.platform.intro}</p>
          </div>
          <div className={`${s.grid} ${s.four}`}>
            {copy.platform.features.map((feature, index) => {
              const Icon = featureIcons[index];
              return (
                <article className={s.tile} key={feature.title}>
                  <span className={s.icon}><Icon size={22} weight="duotone" aria-hidden="true" /></span>
                  <h3>{feature.title}</h3>
                  <ul className={s.dots}>{feature.items.map((item) => <li key={item}>{item}</li>)}</ul>
                </article>
              );
            })}
          </div>
          <p className={s.onDemand}>
            <ChartBar size={20} weight="duotone" aria-hidden="true" />
            <span><strong>{copy.platform.onDemand.title}</strong> · {copy.platform.onDemand.text}</span>
          </p>
        </section>

        <section aria-labelledby="deploy-title">
          <h2 className="h2" id="deploy-title">{copy.deployment.title}</h2>
          <div className={s.grid}>
            {copy.deployment.options.map((option, index) => {
              const Icon = deploymentIcons[index];
              return (
                <article className={s.tile} key={option.name}>
                  <span className={s.icon}><Icon size={22} weight="duotone" aria-hidden="true" /></span>
                  <h3>{option.name}</h3>
                  <p>{option.text}</p>
                  {option.badge && <span className={s.badge}><Clock size={14} weight="bold" aria-hidden="true" />{option.badge}</span>}
                </article>
              );
            })}
          </div>
          <p className={s.note}><Database size={18} weight="bold" aria-hidden="true" />{copy.deployment.ownership}</p>
        </section>

        <section className={s.support} aria-labelledby="support-title">
          <div>
            <h2 className="h2" id="support-title">{copy.support.title}</h2>
            <p className={s.delay}><Clock size={18} weight="bold" aria-hidden="true" />{copy.support.delay}</p>
            <ol className={s.timeline}>
              {copy.support.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
            <p className={s.muted}>{copy.support.calendar}</p>
          </div>
          <div className={s.after}>
            <h3>{copy.support.afterTitle}</h3>
            <ul className={s.checks}>
              {copy.support.after.map((item) => <li key={item}><CheckCircle size={20} weight="fill" aria-hidden="true" />{item}</li>)}
            </ul>
          </div>
        </section>

        <section id="appels-offres" className={s.tender} aria-labelledby="tender-title">
          <span className={s.tenderIcon}><ClipboardText size={28} weight="duotone" aria-hidden="true" /></span>
          <div className={s.tenderBody}>
            <h2 className="h2" id="tender-title">{copy.tender.title}</h2>
            <p>{copy.tender.text}</p>
            <ul className={s.checks}>
              {copy.tender.items.map((item) => <li key={item}><CheckCircle size={20} weight="fill" aria-hidden="true" />{item}</li>)}
            </ul>
          </div>
          <Button href="?type=tender#devis" variant="navy">{copy.tender.action} →</Button>
        </section>

        <section aria-labelledby="cards-uses">
          <h2 className="h2" id="cards-uses">{copy.usesTitle}</h2>
          <div className={s.grid}>
            {copy.uses.map(([title, description]) => (
              <article className={s.use} key={title}><h3>{title}</h3><p>{description}</p></article>
            ))}
          </div>
        </section>

        <section className={s.references} aria-labelledby="refs-title">
          <h2 className="h3" id="refs-title">{copy.references.title}</h2>
          <ul>
            {copy.references.items.map(([name, scope]) => <li key={name}><strong>{name}</strong><span>{scope}</span></li>)}
          </ul>
        </section>

        <CardQuote locale={locale} />

        <section id="faq-cartes" className={s.faq} aria-labelledby="cards-faq">
          <h2 className="h2" id="cards-faq">{copy.faqTitle}</h2>
          <Accordion items={copy.faq} idPrefix="faq-cartes" defaultOpen={null} />
        </section>
      </div>
    </PageShell>
  );
}
