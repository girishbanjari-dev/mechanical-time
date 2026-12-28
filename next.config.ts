import type { NextConfig } from "next";

/** `npm run export` writes a plain static site to /out that works from any folder. */
const isExport = process.env.STATIC_EXPORT === "1";

const config: NextConfig = isExport
  ? {
      reactStrictMode: true,
      output: "export",
      assetPrefix: ".",
      env: { NEXT_PUBLIC_BASE_PATH: "." },
    }
  : {
      reactStrictMode: true,
      async headers() {
        return [
          {
            // The model's file name is stable, so let browsers revalidate it cheaply.
            source: "/models/:file*",
            headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
          },
        ];
      },
    };

export default config;
