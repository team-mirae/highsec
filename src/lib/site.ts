const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "localhost:3000";

/** The production address. Server only: the variable isn't sent to the browser. */
export const SITE_URL = host.startsWith("localhost") ? `http://${host}` : `https://${host}`;
