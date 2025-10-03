export { default } from 'next-auth/middleware';

export const config = {
    //matcher: ['/invoice', '/user'],
    // matcher: ['/admin/:path*'],
    matcher: ['/image-details/:path*', '/user/:path*', '/timeline', '/request', '/live', '/server', '/admin/:path*'],
};
