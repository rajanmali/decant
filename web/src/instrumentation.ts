// Next.js runs register() once when the server starts, and onRequestError for each
// error it catches while handling a request.
import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { start } = await import("@/lib/monitoring");
  start();
}

export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { report } = await import("@/lib/monitoring");
  await report(error, context.routePath);
};
