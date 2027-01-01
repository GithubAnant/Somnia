const secure = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
];

export default {
  devIndicators: false,
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  headers: async () => [{ source: '/:path*', headers: secure }],
};
