import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Clinic detail pages read the full dataset on the server when first rendered.
  outputFileTracingIncludes: {
    "/hospitals/*": ["./public/data/clinics.json"],
  },
};

export default nextConfig;
