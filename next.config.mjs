/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["officeparser", "tesseract.js"],
  outputFileTracingIncludes: {
    "/api/jobs/ingest": [
      "./node_modules/@tesseract.js-data/eng/4.0.0/eng.traineddata.gz",
      "./node_modules/tesseract.js-core/**/*",
      "./node_modules/tesseract.js/src/**/*",
    ],
  },
};

export default nextConfig;
