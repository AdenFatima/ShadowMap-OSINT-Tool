/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next.js dev server blocks cross-origin access to dev/HMR resources by
  // default. This is separate from backend CORS.
  //
  // Add the IP/host you use in the browser while testing on LAN.
  // Example browser URL: http://192.168.18.101:3000
  allowedDevOrigins: [
    '192.168.18.101',
  ],
};

export default nextConfig;
