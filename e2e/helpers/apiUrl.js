const DEFAULT_GRAPHQL = 'http://localhost:4000/graphql';

function getAuditGraphqlUrl() {
  return (
    process.env.AUDIT_GRAPHQL_URL ||
    process.env.REACT_APP_GRAPHQL_HTTP_URL ||
    DEFAULT_GRAPHQL
  );
}

function getAuditApiBaseUrl() {
  if (process.env.AUDIT_API_BASE_URL) return process.env.AUDIT_API_BASE_URL.replace(/\/$/, '');
  if (process.env.REACT_APP_API_BASE_URL) {
    return process.env.REACT_APP_API_BASE_URL.replace(/\/$/, '');
  }
  return getAuditGraphqlUrl().replace(/\/graphql\/?$/i, '');
}

module.exports = { getAuditGraphqlUrl, getAuditApiBaseUrl };