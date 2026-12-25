const graphqlHttp =
  process.env.REACT_APP_GRAPHQL_HTTP_URL || "http://localhost:4000/graphql";
const apiBase =
  process.env.REACT_APP_API_BASE_URL ||
  graphqlHttp.replace(/\/graphql\/?$/i, "");
const frontend = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";

async function check(label, url, init) {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`${label}: HTTP ${res.status} ${url}`);
  return res;
}

async function main() {
  await check("backend health", `${apiBase}/health`);
  await check("graphql", graphqlHttp, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: "{ __typename }" }),
  });
  await check("frontend", frontend);
  console.log("verify:local ok");
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});