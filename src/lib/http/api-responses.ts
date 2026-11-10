import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function unauthorizedResponse() {
  return NextResponse.json({ message: "Authentication required." }, { status: 401 });
}

export function forbiddenResponse(
  message = "You do not have permission to perform this action.",
) {
  return NextResponse.json({ message }, { status: 403 });
}

export function documentNotFoundResponse() {
  return NextResponse.json({ message: "Document not found." }, { status: 404 });
}

export function validationErrorResponse(error: ZodError) {
  return NextResponse.json(
    {
      message: "The request contains invalid data.",
      errors: error.flatten().fieldErrors,
    },
    { status: 400 },
  );
}
