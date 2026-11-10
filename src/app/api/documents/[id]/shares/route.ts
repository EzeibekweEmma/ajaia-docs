import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/current-user";
import {
  documentNotFoundResponse,
  forbiddenResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from "@/lib/http/api-responses";
import {
  grantDocumentAccess,
  listDocumentCollaborators,
} from "@/lib/sharing/service";
import { documentIdSchema } from "@/lib/validation/documents";
import { shareDocumentSchema } from "@/lib/validation/sharing";

type SharesRouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: SharesRouteContext) {
  const user = await getCurrentUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const parsedId = documentIdSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return documentNotFoundResponse();
  }

  const result = await listDocumentCollaborators(parsedId.data, user.id);

  if (result.status === "not_found") {
    return documentNotFoundResponse();
  }

  if (result.status === "editor" || result.status === "viewer") {
    return forbiddenResponse("Only the document owner can view collaborators.");
  }

  return NextResponse.json({ collaborators: result.collaborators });
}

export async function POST(request: Request, context: SharesRouteContext) {
  const user = await getCurrentUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const parsedId = documentIdSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return documentNotFoundResponse();
  }

  const requestBody: unknown = await request.json().catch(() => null);
  const parsedBody = shareDocumentSchema.safeParse(requestBody);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  const result = await grantDocumentAccess(
    parsedId.data,
    user.id,
    parsedBody.data.userId,
    parsedBody.data.role,
  );

  switch (result.status) {
    case "created":
      return NextResponse.json(
        { collaborator: result.collaborator },
        { status: 201 },
      );
    case "editor":
    case "viewer":
      return forbiddenResponse("Only the document owner can share this document.");
    case "not_found":
      return documentNotFoundResponse();
    case "self_share":
      return NextResponse.json(
        { message: "You cannot share a document with yourself." },
        { status: 400 },
      );
    case "user_not_found":
      return NextResponse.json(
        { message: "The selected user does not exist." },
        { status: 400 },
      );
    case "duplicate":
      return NextResponse.json(
        { message: "This user already has access to the document." },
        { status: 409 },
      );
  }
}
