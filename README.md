# ERAICO — site web

Site vitrine bilingue (FR/EN) d'ERAICO : Énergie, Robotique, Intelligence Artificielle.

- Next.js 15 (App Router, export statique), React 19, TypeScript strict
- Tailwind CSS v4, framer-motion, lucide-react
- Police Montserrat auto-hébergée (`app/fonts`)

## Développement

```bash
npm install
npm run dev
```

## Production

```bash
npm run build   # génère le site statique dans out/
```

La branche `deploy` contient le contenu de `out/`, déployé sur Hostinger.
