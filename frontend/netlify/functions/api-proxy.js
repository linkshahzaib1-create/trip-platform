/**
 * Proxies /api/* from the Netlify site to a reachable backend URL.
 * Set BACKEND_BASE_URL to your tunnel/public origin (no trailing slash), e.g.
 *   https://abc123.ngrok-free.app
 * Localhost alone is not reachable from Netlify — expose the API with a tunnel.
 */

const HOP_BY_HOP = new Set([
  "host",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "content-length",
  "x-forwarded-host",
]);

function resolveApiPath(event) {
  const rawPath = event.path || "";

  if (rawPath.startsWith("/api/")) {
    return rawPath;
  }

  const splat = event.pathParameters?.splat;
  if (typeof splat === "string" && splat.length > 0) {
    return `/api/${splat.replace(/^\/+/, "")}`;
  }

  const match = rawPath.match(/\/\.netlify\/functions\/api-proxy\/?(.*)$/);
  if (match) {
    const rest = match[1] || "";
    return rest ? `/api/${rest}` : "/api";
  }

  return rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
}

function buildUpstreamHeaders(event) {
  const headers = {};
  for (const [key, value] of Object.entries(event.headers || {})) {
    if (!value) continue;
    if (HOP_BY_HOP.has(key.toLowerCase())) continue;
    headers[key] = value;
  }
  return headers;
}

exports.handler = async function handler(event) {
  const backendBaseUrl = (process.env.BACKEND_BASE_URL || "").trim();

  if (!backendBaseUrl) {
    return {
      statusCode: 500,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        error: "BACKEND_BASE_URL is not configured",
        hint: "Set it in Netlify Site settings → Environment variables to your public backend URL (tunnel).",
      }),
    };
  }

  const apiPath = resolveApiPath(event);
  const query = event.rawQuery ? `?${event.rawQuery}` : "";
  const upstream = `${backendBaseUrl.replace(/\/+$/, "")}${apiPath}${query}`;

  const method = event.httpMethod || "GET";
  const hasBody = !(method === "GET" || method === "HEAD");

  try {
    const response = await fetch(upstream, {
      method,
      headers: buildUpstreamHeaders(event),
      body: hasBody ? event.body : undefined,
      redirect: "manual",
    });

    const responseBody = await response.text();
    const contentType =
      response.headers.get("content-type") || "application/json";

    return {
      statusCode: response.status,
      headers: {
        "content-type": contentType,
        "cache-control": "no-store",
      },
      body: responseBody,
    };
  } catch (error) {
    return {
      statusCode: 502,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        error: "Failed to reach backend service",
        upstream,
        details: String(error && error.message ? error.message : error),
      }),
    };
  }
};
