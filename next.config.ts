import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['ical.js', 'garmin-connect', '@anthropic-ai/sdk'],
  // Adressen des alten Dashboards
  async redirects() {
    return [
      { source: '/dashboard', destination: '/', permanent: false },
      { source: '/training', destination: '/sport/plan', permanent: false },
      { source: '/analyse', destination: '/sport/analyse', permanent: false },
      { source: '/musik', destination: '/hobbys', permanent: false },
    ]
  },
};

export default nextConfig;
