export default {
  distDir: process.env.BHAVYTA_E2E === "1" ? ".next-test" : ".next",
  poweredByHeader: false,
  images: {
    unoptimized: true, // Cloudinary serves the optimized images directly.
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};
