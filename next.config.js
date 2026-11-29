/** @type {import('next').NextConfig} */
const nextConfig = {
    // poweredByHeader: false,
    reactStrictMode: true,
    // The former "about" page is part of the landing page now; old links keep working.
    async redirects() {
        return [{ source: '/about', destination: '/', permanent: false }];
    },
};

module.exports = nextConfig;
