import nextConfig from '../next.config.mjs';

const requiredHeaders = [
  'Strict-Transport-Security',
  'X-Frame-Options',
  'X-Content-Type-Options',
  'Referrer-Policy',
  'Permissions-Policy'
];

async function verify() {
  console.log('Verifying security headers...');

  if (typeof nextConfig.headers !== 'function') {
    console.error('❌ Error: headers function is missing in next.config.mjs');
    process.exit(1);
  }

  const headersList = await nextConfig.headers();
  const globalHeaders = headersList.find(h => h.source === '/(.*)');

  if (!globalHeaders) {
     console.error('❌ Error: No global headers configured for source "/(.*)"');
     process.exit(1);
  }

  const missing = requiredHeaders.filter(req =>
    !globalHeaders.headers.some(h => h.key === req)
  );

  if (missing.length > 0) {
    console.error('❌ Error: Missing required security headers:', missing.join(', '));
    process.exit(1);
  }

  console.log('✅ Security headers verification passed.');
}

verify().catch(err => {
  console.error('❌ Unexpected error:', err);
  process.exit(1);
});
