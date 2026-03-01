/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  async rewrites() {
    return [
      {
        // Proxy /api/* to FastAPI.
        // INTERNAL_API_URL is used for server-side (Docker: http://api:8000).
        // Falls back to localhost for running outside Docker.
        source: "/api/:path*",
        destination: `${process.env.INTERNAL_API_URL ?? "http://localhost:8000"}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
