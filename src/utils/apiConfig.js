const DEFAULT_GRAPHQL_HTTP = "http://localhost:4000/graphql";

export const getGraphqlHttpUrl = () =>
  process.env.REACT_APP_GRAPHQL_HTTP_URL || DEFAULT_GRAPHQL_HTTP;

export const getGraphqlWsUrl = () => {
  if (process.env.REACT_APP_GRAPHQL_WS_URL) {
    return process.env.REACT_APP_GRAPHQL_WS_URL;
  }
  const http = getGraphqlHttpUrl();
  if (http.startsWith("https://")) {
    return http.replace(/^https:\/\//, "wss://");
  }
  return http.replace(/^http:\/\//, "ws://");
};

export const getRestApiBaseUrl = () =>
  process.env.REACT_APP_API_BASE_URL ||
  getGraphqlHttpUrl().replace(/\/graphql\/?$/i, "");