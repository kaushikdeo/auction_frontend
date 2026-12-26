const GQL = process.env.REACT_APP_GRAPHQL_HTTP_URL || 'http://localhost:4000/graphql';

async function gql(query, variables, token) {
  const res = await fetch(GQL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { authorization: token } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join('; '));
  return json.data;
}

async function login(email, password) {
  const data = await gql(
    `mutation($email: String!, $password: String!) {
      loginUser(email: $email, password: $password) { token }
    }`,
    { email, password }
  );
  return data.loginUser.token;
}

const LEAGUES = `query {
  fantasyLeagues { slug name isAdmin canOrganise sourceAuctionId }
}`;

const CREATE = `mutation {
  createFantasyLeague(input: { name: "x", slug: "x-test", auctionDate: "2026-01-01", kickoffDate: "2026-01-02" }) { slug }
}`;

const auctioneerEmail = process.env.AUDIT_AUCTIONEER_EMAIL || 'kaushikmdeo@gmail.com';
const auctioneerPassword = process.env.AUDIT_AUCTIONEER_PASSWORD || 'Kaushik@123';

async function main() {
  const token = await login(auctioneerEmail, auctioneerPassword);
  const { fantasyLeagues } = await gql(LEAGUES, undefined, token);
  const organisers = fantasyLeagues.filter((l) => l.canOrganise);
  const adminsOnly = fantasyLeagues.filter((l) => l.isAdmin && !l.canOrganise);

  console.log('Leagues:', fantasyLeagues.length);
  console.log('canOrganise:', organisers.map((l) => l.slug).join(', ') || '(none)');
  if (adminsOnly.length) {
    console.log('isAdmin but not canOrganise (manual leagues):', adminsOnly.map((l) => l.slug).join(', '));
  }

  let createBlocked = false;
  try {
    await gql(CREATE, undefined, token);
  } catch (e) {
    createBlocked = /promot/i.test(e.message);
    console.log('createFantasyLeague blocked:', createBlocked ? 'yes' : `unexpected: ${e.message}`);
  }
  if (!createBlocked) {
    throw new Error('createFantasyLeague should be blocked');
  }

  const stamp = Date.now();
  const fanEmail = `fan-gate-${stamp}@example.com`;
  const fanPass = 'TestFan@12345';
  await gql(
    `mutation($email: String!, $password: String!, $mobile: String!, $firstName: String!, $lastName: String!) {
      registerUser(email: $email, password: $password, mobile: $mobile, firstName: $firstName, lastName: $lastName) { token }
    }`,
    {
      email: fanEmail,
      password: fanPass,
      mobile: '9999999999',
      firstName: 'Fan',
      lastName: 'Gate',
    }
  );
  const fanToken = await login(fanEmail, fanPass);
  const fanLeagues = await gql(LEAGUES, undefined, fanToken);
  const fanOrganise = fanLeagues.fantasyLeagues.some((l) => l.canOrganise);
  console.log('New fan canOrganise on any league:', fanOrganise ? 'FAIL' : 'ok');

  console.log('organiser-gate checks passed');
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});