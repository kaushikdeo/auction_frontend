export function normalizeConnectionBuckets(connectionBucket) {
  if (!connectionBucket) return [];
  return Array.isArray(connectionBucket) ? connectionBucket : [connectionBucket];
}

export function isUserInConnectionBucket(connections, userId, bucketName) {
  const bucket = (bucketName || "").trim();
  if (!bucket) return false;
  if (!userId || !Array.isArray(connections)) return false;

  const entry = connections.find((c) => c?.user?.userId === userId);
  if (!entry) return false;

  return normalizeConnectionBuckets(entry.connectionBucket).includes(bucket);
}

export function getRosterBucketLabel(bucketName) {
  const bucket = (bucketName || "").trim();
  return bucket || null;
}

/** `filter` is `ALL` (any connection) or a bucket name. */
export function isUserInPlayerPoolFilter(connections, userId, filter) {
  if (!userId || !Array.isArray(connections)) return false;
  const entry = connections.find((c) => c?.user?.userId === userId);
  if (!entry) return false;
  if (!filter || filter === "ALL") return true;
  return normalizeConnectionBuckets(entry.connectionBucket).includes(filter);
}

export function isUserInAuctionPlayerBucket(playerBucket, userId) {
  if (!userId || !Array.isArray(playerBucket)) return false;
  return playerBucket.some((p) => p?.userId === userId);
}