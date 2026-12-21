/** @type {import('next').NextConfig} */
const parseImageRemotePatterns = () => {
  const raw = process.env.NEXT_IMAGE_REMOTE_HOSTS || '';
  const items = raw
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);

  if (items.length === 0) return [];

  const patterns = [];

  for (const item of items) {
    try {
      const asUrl =
        item.startsWith('http://') || item.startsWith('https://')
          ? new URL(item)
          : new URL(`https://${item}`);

      patterns.push({
        protocol: asUrl.protocol.replace(':', ''),
        hostname: asUrl.hostname,
        ...(asUrl.port ? { port: asUrl.port } : {})
      });
    } catch {}
  }

  return patterns;
};

const nextConfig = {
  images: {
    remotePatterns:
      parseImageRemotePatterns()
  },
  reactStrictMode: false,
  poweredByHeader: false,
  transpilePackages: ['shiki'],
  output: process.env.NODE_ENV !== 'production' ? undefined : 'standalone',
  experimental: {
    optimizeCss: false,
    ...(process.env.NEXT_BUILD_CPUS
      ? { cpus: Number(process.env.NEXT_BUILD_CPUS) }
      : {})
  },
  async headers() {
    const allowIndexing = process.env.NEXT_PUBLIC_ALLOW_INDEXING === 'true';
    const securityHeaders = [
      {
        key: 'X-Content-Type-Options',
        value: 'nosniff'
      },
      {
        key: 'X-Frame-Options',
        value: 'SAMEORIGIN'
      },
      {
        key: 'Referrer-Policy',
        value: 'strict-origin-when-cross-origin'
      },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(self)'
      },
      {
        key: 'X-DNS-Prefetch-Control',
        value: 'on'
      },
      {
        key: 'Content-Security-Policy',
        value: "frame-ancestors 'self'"
      },
      ...(!allowIndexing
        ? [
            {
              key: 'X-Robots-Tag',
              value: 'noindex, nofollow, noarchive'
            }
          ]
        : []),
      ...(process.env.NODE_ENV === 'production'
        ? [
            {
              key: 'Strict-Transport-Security',
              value: 'max-age=31536000; includeSubDomains'
            }
          ]
        : [])
    ];

    return [
      {
        source: '/(.*)',
        headers: securityHeaders
      },
      {
        source: '/maps/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400'
          }
        ]
      }
    ];
  },
  // module: {
  //   rules: [
  //     {
  //       test: /\.scss$/,
  //       use: [
  //         "style-loader",
  //         "css-loader",
  //         "sass-loader"
  //       ]
  //     }
  //   ]
  // },
  ...(process.env.NODE_ENV === 'production' && {
    compiler: {
      removeConsole: true
    }
  })
};

module.exports = nextConfig;
