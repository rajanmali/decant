// Error reports from the web server to Sentry. Does nothing unless SENTRY_DSN is set.
// A report says where the code failed and with what kind of error, never what anyone typed.
import * as Sentry from "@sentry/node";

export function start(transport?: Sentry.NodeOptions["transport"]) {
  if (!process.env.SENTRY_DSN) return;
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    transport,
    // The automatic extras record requests, headers and console lines, so all are off.
    defaultIntegrations: false,
    beforeSend(event) {
      // A message can quote data, so only its type and stack are sent.
      for (const error of event.exception?.values ?? []) error.value = "";
      return event;
    },
  });
}

// `route` is the pattern, such as /perfumes/[id], not the address that was visited.
export async function report(error: unknown, route: string) {
  if (!Sentry.isInitialized()) return;
  Sentry.captureException(error, { tags: { route } });
  await Sentry.flush(2000);
}
