async function fetchTwoCaptainsAndBucket(page, graphqlUrl) {
  return page.evaluate(async (graphqlUrl) => {
    const token = JSON.parse(localStorage.getItem("auth_token"));
    const res = await fetch(graphqlUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        query: `query {
          getMe {
            connectionBuckets
            connections {
              connectionBucket
              user { email firstName lastName userId }
            }
          }
        }`,
      }),
    });
    const me = (await res.json()).data?.getMe;
    if (!me?.connections?.length) return null;

    const normalize = (bucket) =>
      Array.isArray(bucket) ? bucket : bucket ? [bucket] : [];

    const usersInBucket = (label) =>
      me.connections
        .filter((entry) => normalize(entry.connectionBucket).includes(label))
        .map((entry) => entry.user)
        .filter(Boolean);

    const candidates = [
      "PoolA",
      ...(me.connectionBuckets || []),
      ...new Set(
        me.connections.flatMap((c) => normalize(c.connectionBucket))
      ),
    ];

    for (const bucket of candidates) {
      if (!bucket) continue;
      const users = usersInBucket(bucket);
      if (users.length >= 2) {
        return {
          bucket,
          captains: users.slice(0, 2).map((u) => ({
            email: u.email,
            name: `${u.firstName} ${u.lastName}`,
          })),
        };
      }
    }
    return null;
  }, graphqlUrl);
}

module.exports = { fetchTwoCaptainsAndBucket };