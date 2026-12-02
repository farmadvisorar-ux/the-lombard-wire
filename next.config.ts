import type { NextConfig } from "next";

const isStaticExport = process.env.NEXT_PUBLIC_STATIC_HOST === "1";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(isStaticExport
    ? {
        output: "export",
        basePath: "/the-lombard-wire",
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
