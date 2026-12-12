/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The site is one static page: `next build` writes plain files to out/,
  // which is what GitHub Pages serves.
  output: "export",
};

module.exports = nextConfig;
