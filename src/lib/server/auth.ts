/**
 * Optional write protection.
 * When BENCH_API_KEY is set, mutating routes require
 * `Authorization: Bearer <key>` or `x-bench-api-key: <key>`.
 * When unset, all routes stay open (local/dev default).
 */
export function requireWriteAccess(req: Request): Response | null {
  const expected = process.env.BENCH_API_KEY;
  if (!expected) return null;

  const header = req.headers.get("authorization");
  const bearer = header?.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : null;
  const alt = req.headers.get("x-bench-api-key")?.trim() ?? null;
  const got = bearer || alt;
  if (got && got === expected) return null;

  return Response.json(
    { error: "unauthorized", detail: "Set Authorization: Bearer <BENCH_API_KEY>" },
    { status: 401 },
  );
}
