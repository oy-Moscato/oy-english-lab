import { getChatGPTUser } from "../chatgpt-auth";

export type RequestContext = {
  user: Awaited<ReturnType<typeof getChatGPTUser>> & { email: string };
  userKey: string;
  timezone: string;
  today: string;
};

export async function getRequestContext(
  request: Request,
): Promise<RequestContext | null> {
  const user = await getChatGPTUser();
  if (!user) return null;

  const userKey = user.email.trim().toLowerCase();
  const timezone = getTimezone(request);

  return {
    user: { ...user, email: user.email.trim() },
    userKey,
    timezone,
    today: dateKey(new Date(), timezone),
  };
}

export function getTimezone(request: Request): string {
  const candidate = request.headers.get("x-user-timezone")?.trim();
  if (!candidate) return "UTC";

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: candidate }).format();
    return candidate;
  } catch {
    return "UTC";
  }
}

export function dateKey(date: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}
