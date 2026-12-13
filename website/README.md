# env-sync website

Single-page marketing and installation site for env-sync. Built with React,
TypeScript, and Vite.

No backend or database is required. The site is fully static, and the latest
version is fetched from the npm registry at runtime with a built-in fallback.

## Development

Requires Node.js 22+.

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

The production output is written to `dist/`.

## Deploy

Deploy `website/dist/` to any static host:

- **Cloudflare Pages:** root `website`, build `npm run build`, output `dist`
- **Netlify / Vercel:** same build command and output directory
- **GitHub Pages:** publish `website/dist/`. Vite uses a relative base, so the
  site also works from a repository subpath such as `/env-sync/`.

There are no environment variables, server functions, or database migrations.
