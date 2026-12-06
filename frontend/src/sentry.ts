import * as Sentry from "@sentry/solid";
import { solidRouterBrowserTracingIntegration } from "@sentry/solid/solidrouter";

const dsn = import.meta.env.VITE_SENTRY_DSN;

function sampleRate(value: string | undefined, fallback: number): number {
    const rate = Number(value);
    return value !== undefined && value !== "" && rate >= 0 && rate <= 1 ? rate : fallback;
}

// Sentry only runs when a DSN is provided at build time (VITE_SENTRY_DSN), so
// local development and tests send nothing unless you opt in.
if (dsn) {
    Sentry.init({
        dsn,
        environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
        release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
        // Keep auth data out of Sentry: request bodies carry passwords and
        // tokens, cookies carry sessions, and query strings carry reset and
        // verification tokens. Users are identified by ID only (setSentryUser).
        dataCollection: {
            userInfo: false,
            cookies: false,
            httpBodies: [],
            urlQueryParams: false,
        },
        integrations: [
            solidRouterBrowserTracingIntegration(),
            Sentry.replayIntegration({
                maskAllText: true,
                maskAllInputs: true,
                blockAllMedia: true,
            }),
        ],
        tracesSampleRate: sampleRate(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE, 0.2),
        // tracePropagationTargets is left at its default (same-origin only):
        // API calls go to same-origin /api, so they carry sentry-trace and
        // baggage headers and frontend and backend spans join one trace.
        // Record replays only for sessions that hit an error.
        replaysSessionSampleRate: 0,
        replaysOnErrorSampleRate: 1.0,
        // Sentry Logs are on by default in SDK v11; send them with Sentry.logger.*.
    });
}

/** Identify the signed-in user by ID only, or clear it on sign-out. */
export function setSentryUser(userId: number | string | null | undefined): void {
    Sentry.setUser(userId == null ? null : { id: String(userId) });
}
