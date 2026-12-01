/**
 * Application configuration
 *
 * Set USE_API to true to fetch/persist data via REST API.
 * Set USE_API to false to use browser localStorage (default).
 */
import { resolveApiBase } from "./apiEnvironment.js";

export const USE_API = true;
const TEST_LOCAL = false;

/**
 * Base URL for the API server.
 * Only used when USE_API is true.
 */
export const API_BASE_URL = resolveApiBase(
    import.meta.env.MODE, window.location,
    import.meta.env.VITE_API_BASE_URL, TEST_LOCAL,
);

/** School identifier used as the path prefix for all API requests. */
export const SCHOOL = "purdue";
