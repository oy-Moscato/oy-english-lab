export function apiErrorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "Unexpected error";
  const detail =
    error instanceof Error && error.cause instanceof Error
      ? error.cause.message
      : "";
  const combined = `${message}\n${detail}`;

  if (combined.includes("no such table")) {
    return Response.json(
      {
        error:
          "The learning database is not initialized yet. Generate and apply the committed Drizzle migration before using the study workspace.",
      },
      { status: 500 },
    );
  }

  return Response.json(
    { error: "Something went wrong while saving your learning data." },
    { status: 500 },
  );
}

export function unauthorizedResponse() {
  return Response.json(
    { error: "Sign in with ChatGPT to use your personal learning space." },
    { status: 401 },
  );
}
