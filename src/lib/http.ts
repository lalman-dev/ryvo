import { NextResponse } from "next/server";

/**
 * Consistent, safe error body: `error` is a user-facing message (the web UI
 * already reads it), `code` is a stable machine-readable identifier.
 * Never pass raw exception messages here.
 */
export function apiError(status: number, error: string, code: string) {
  return NextResponse.json({ error, code }, { status });
}

export const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
