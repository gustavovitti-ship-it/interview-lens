// Vercel project configuration. Replaces vercel.json.
// Docs: https://vercel.com/docs/project-configuration/vercel-ts
//
// The optional `@vercel/config` package isn't installed by default; this file
// works as either a typed config (when installed) or a plain JSON-shaped export
// that Vercel accepts. Keeping it framework-agnostic and conservative — Next.js
// 16 detection happens automatically.

const config = {
  framework: "nextjs",
  buildCommand: "npm run build",
  installCommand: "npm install",
  // Default function timeout is 300s on all plans now, so /api/analyze
  // doesn't need an explicit override. We leave functions{} unset.
} as const;

export default config;
