// Next.js 16 renamed middleware to proxy; re-export next-auth's middleware handler.
export { default as proxy } from 'next-auth/middleware';

export const config = {
    //matcher: ['/invoice', '/user'],
    // matcher: ['/admin/:path*'],
    matcher: ['/image-details/:path*', '/user/:path*', '/timeline', '/request', '/live', '/server', '/admin/:path*'],
};
