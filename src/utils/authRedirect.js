const SAFE_PREFIXES = ['/fantasy', '/role', '/auctioneerDashboard', '/playerDashboard', '/viewerAuctionList', '/change-password'];

export function authReturnPath(location, fallback = '/fantasy') {
  const from = location?.state?.from;
  const pathname = typeof from === 'string' ? from : from?.pathname;
  if (!pathname || pathname === '/login' || pathname === '/register') {
    return fallback;
  }
  if (pathname === '/' || SAFE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return pathname;
  }
  return fallback;
}