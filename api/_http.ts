import type { ApiErrorCode } from "../shared/types.js";

const STATUS: Record<ApiErrorCode, number> = {
  bad_url: 400,
  bad_request: 400,
  not_found: 404,
  no_code: 422,
  no_cards: 422,
  busy: 503,
};

export class ApiFailure extends Error {
  constructor(readonly code: ApiErrorCode) {
    super(code);
  }
}

/** Reads the JSON body, runs the work, and logs only the endpoint, outcome and duration. */
export async function handle(
  name: string,
  request: Request,
  maxChars: number,
  work: (body: any) => Promise<object>,
): Promise<Response> {
  const started = Date.now();
  let status = 200;
  let outcome = "ok";
  let result: object;
  try {
    const text = await request.text();
    if (text.length > maxChars) throw new ApiFailure("bad_request");
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      throw new ApiFailure("bad_request");
    }
    if (typeof body !== "object" || body === null) throw new ApiFailure("bad_request");
    result = await work(body);
  } catch (error) {
    const code = error instanceof ApiFailure ? error.code : "busy";
    status = STATUS[code];
    outcome = code;
    result = { error: code };
  }
  console.log(`${name} ${outcome} ${Date.now() - started}ms`);
  return Response.json(result, { status });
}
