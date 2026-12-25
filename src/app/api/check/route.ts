import { analyzeInput, CheckError } from "@/lib/analyze";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = rateLimit(clientKey(request));
  if (!limited.ok) {
    return Response.json(
      { error: "rate_limited", retryAfterSec: limited.retryAfterSec },
      {
        status: 429,
        headers: { "retry-after": String(limited.retryAfterSec) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_url" }, { status: 400 });
  }

  const input =
    typeof body === "object" &&
    body !== null &&
    "input" in body &&
    typeof (body as { input: unknown }).input === "string"
      ? (body as { input: string }).input
      : "";

  try {
    const result = await analyzeInput(input);
    return Response.json(result, {
      headers: { "cache-control": "no-store" },
    });
  } catch (error) {
    if (error instanceof CheckError) {
      return Response.json({ error: error.code }, { status: 400 });
    }
    return Response.json({ error: "fetch_failed" }, { status: 500 });
  }
}
