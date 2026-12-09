# SENOU Solutions — site web

Site vitrine bilingue de SENOU Solutions (senousolutions.com) : accueil one-page, pages Cartes digitales, FAQ, Support, Nous contacter, Conditions générales et Politique de confidentialité. Français à la racine (`/`), anglais sous `/en`.

## Technologies

- Next.js 15 (App Router), React 19, TypeScript
- Motion (animations), Lenis (défilement fluide)
- CSS Modules + variables CSS (tokens), police Plus Jakarta Sans via `next/font`
- Icônes Phosphor
- Tests : Vitest

## Lancer le projet

Prérequis : Node.js 20 ou plus récent.

```bash
npm install
npm run dev
```

Le site est alors disponible sur http://localhost:3000 (FR) et http://localhost:3000/en (EN).

## Mettre en production

```bash
npm run build
npm start
```

Le site se déploie tel quel sur Vercel (hôte recommandé pour Next.js) ou sur tout serveur Node.js.

### Déployer sur Vercel

```bash
npx vercel login      # une seule fois, ouvre le navigateur
npx vercel            # préversion privée (URL *.vercel.app)
npx vercel --prod     # mise en production
```

Les dossiers de travail (`senou-pack/`, `CLAUDE.md`, `PREMIER-PROMPT.md`) ne sont pas envoyés (`.vercelignore`).

**Préversion et indexation :** tant que la variable d'environnement `SITE_LIVE` ne vaut pas `1`, le site envoie un en-tête `noindex` et `robots.txt` bloque les moteurs de recherche. Au lancement officiel (pages légales validées) : dans Vercel, Settings → Environment Variables, ajouter `SITE_LIVE = 1` (Production), puis redéployer. Le sitemap est alors annoncé dans `robots.txt`.

**Domaine :** dans Vercel, Settings → Domains, ajouter `senousolutions.com` et `www.senousolutions.com`, puis reporter chez le registraire les enregistrements DNS indiqués par Vercel.

### Activer les devis Cartes digitales

Le formulaire utilise la route serveur `POST /api/card-quotes` et requiert un hébergement Next.js avec Node.js. Les anciennes URL `/cartes-digitales.html` redirigent vers `/cartes-digitales`.

1. Dans [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/), créez un widget en mode **Invisible**. Autorisez les noms d’hôte qui serviront le formulaire. Pour les préversions, utilisez un widget distinct et une adresse de préversion stable.
2. Dans [Resend](https://resend.com/docs/dashboard/domains/introduction), vérifiez le domaine de l’expéditeur et créez une clé d’envoi pour ce domaine. Les devis sont envoyés à `contact@senousolutions.com`.
3. Dans Vercel → Settings → Environment Variables, configurez les variables de [`.env.example`](.env.example) dans l’environnement voulu puis redéployez. Séparez les hôtes autorisés par des virgules dans `TURNSTILE_ALLOWED_HOSTNAMES`. Pour un essai local, renseignez `.env.local` et autorisez `localhost` dans un widget dédié.

Si l’envoi automatique est indisponible, le formulaire propose de préparer un e-mail avec les informations saisies. Le visiteur l’envoie depuis sa messagerie. Le serveur refuse l’envoi sans configuration complète et ne transmet aucun message tant que Cloudflare n’a pas validé le jeton, l’action et le nom d’hôte.

#### Messagerie locale sur N0C

Dans l’environnement privé de l’application Next.js sur N0C, utilisez `QUOTE_EMAIL_TRANSPORT=sendmail` et `QUOTE_EMAIL_FROM=contact@senousolutions.com`. L’application utilise alors le service de messagerie du serveur. Renseignez aussi la clé secrète Turnstile et les hôtes autorisés. La clé publique Turnstile doit être disponible à la compilation. Pour conserver l’animation de fêtes, compilez avec `NEXT_PUBLIC_HOLIDAY_EDITION=1`.

## Où modifier quoi

| Besoin | Fichier |
|---|---|
| Textes de l'accueil (hero, services, réalisations, FAQ, pied de page…) | `content/fr.ts` et `content/en.ts` |
| Textes des pages intérieures, libellés d'interface, pages légales | `content/pages.fr.ts` et `content/pages.en.ts` |
| Routes FR ↔ EN, hreflang | `content/i18n.ts` |
| Couleurs, rayons, ombres, thème clair / sombre | `app/globals.css` (tokens issus de `senou-pack/brand/tokens.css`) |
| Logos | `public/brand/` (clair, sombre, icône) ; favicon `app/icon.svg` |
| Logos et captures des réalisations et partenaires | `public/logos/`, `public/work/`, liés dans `content/media.ts` |
| Sections de l'accueil | `components/sections/` |
| Composants réutilisables (boutons, pastilles, accordéon…) | `components/ui/` |

Les fichiers FR et EN doivent garder exactement les mêmes clés : `npm run build` échoue sinon.

## Modifier la FAQ sans toucher au code

La FAQ (accueil, page FAQ, page Support) peut être gérée dans une feuille Google Sheets :

1. Dans Google Sheets : Fichier → Importer → `content/faq-modele.csv` (la FAQ actuelle, en FR et en EN).
2. Colonnes : `langue` (fr ou en), `categorie`, `question`, `reponse`, `accueil` (« oui » pour l'afficher sur la page d'accueil), `ordre` (facultatif).
3. Fichier → Partager → Publier sur le web → choisir la feuille et le format **CSV** → Publier. Copier le lien.
4. Dans Vercel : Settings → Environment Variables → `FAQ_SHEET_URL` = ce lien, puis redéployer une fois.

Ensuite, chaque modification de la feuille apparaît sur le site en 5 minutes environ, sans redéploiement. Si la feuille est vide, mal remplie ou injoignable, le site affiche la FAQ de `content/` : il n'y a jamais de page vide.

## Langues

- Routes FR : `app/(fr)/` ; routes EN : `app/(en)/en/`. Chaque groupe a son propre `<html lang>`.
- Le sélecteur FR | EN de la navigation renvoie vers la page équivalente dans l'autre langue.

## Points à compléter avant mise en ligne

La liste des contenus à valider (opérateurs de paiement, descriptions des réalisations, WhatsApp, réseaux sociaux, mentions légales) se trouve dans `content/placeholders.md`. Les pages légales doivent être relues par un juriste.

## Thème clair / sombre

Un bouton rond fixé sur le bord droit de l'écran permet de basculer entre les modes clair et sombre. Au premier affichage, le site utilise la préférence du système. Le choix est mémorisé dans le navigateur du visiteur. Pour imposer un seul fond, retirer `<ThemeToggle />` dans `components/layout/RootDocument.tsx`.

## Édition de fin d’année 2026

Pour prévisualiser l’édition sur l’accueil français et anglais, lancer
`NEXT_PUBLIC_HOLIDAY_EDITION=1 npm run dev`.

Période proposée du 1er décembre 2026 au 6 janvier 2027 inclus.
Compiler le site avec `NEXT_PUBLIC_HOLIDAY_EDITION=1 npm run build`
en conservant le réglage `SITE_LIVE` de l’environnement de publication.
Le site conserve l’édition de sa dernière compilation. Pour revenir à
l’accueil habituel le 7 janvier, recompiler sans la variable festive et
déployer la nouvelle version.
