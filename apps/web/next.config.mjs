const API = process.env.API_URL ?? "http://localhost:4000";

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  transpilePackages: ["@mrp/shared"],
  // Browser calls stay same-origin; Next forwards them to the API.
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${API}/api/:path*` },
      { source: "/uploads/:path*", destination: `${API}/uploads/:path*` },
    ];
  },
};
