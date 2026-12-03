// `npm run build` sets STATIC_EXPORT=1 -> plain HTML in /out (for Netlify).
// The editor (/admin) and the save API (/api) use the `.dev.tsx` / `.dev.ts` file
// extensions, which Next only recognises in `next dev`, so they never ship in the export.
const isExport = !!process.env.STATIC_EXPORT;

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: isExport ? "export" : undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  pageExtensions: isExport ? ["tsx", "ts"] : ["tsx", "ts", "dev.tsx", "dev.ts"],
};

export default nextConfig;
