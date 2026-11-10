import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/current-user";
import {
  documentNotFoundResponse,
  forbiddenResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from "@/lib/http/api-responses";
import {
  revokeDocumentAccess,
  updateDocumentAccess,
} from "@/lib/sharing/service";
import { documentIdSchema } from "@/lib/validation/documents";
import { updateShareSchema } from "@/lib/validation/sharing";

type ShareRouteContext = {
  params: Promise<{ id: string; shareId: string }>;
};

async function parseParams(context: ShareRouteContext) {
  const params = await context.params;
  const documentId = documentIdSchema.safeParse(params.id);
  const shareId = documentIdSchema.safeParse(params.shareId);

  return documentId.success && shareId.success
    ? { documentId: documentId.data, shareId: shareId.data }
    : null;
}

function sharingPermissionResponse(status: "editor" | "viewer" | "not_found") {
  if (status === "not_found") {
    return documentNotFoundResponse();
  }

  return forbiddenResponse("Only the document owner can manage access.");
}

export async function PATCH(request: Request, context: ShareRouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return unauthorizedResponse();
  }

  const params = await parseParams(context);
  if (!params) {
    return documentNotFoundResponse();
  }

  const requestBody: unknown = await request.json().catch(() => null);
  const parsedBody = updateShareSchema.safeParse(requestBody);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  const result = await updateDocumentAccess(
    params.documentId,
    user.id,
    params.shareId,
    parsedBody.data.role,
  );

  if (
    result.status === "editor" ||
    result.status === "viewer" ||
    result.status === "not_found"
  ) {
    return sharingPermissionResponse(result.status);
  }

  if (result.status === "collaborator_not_found") {
    return NextResponse.json({ message: "Collaborator not found." }, { status: 404 });
  }

  return NextResponse.json({ collaborator: result.collaborator });
}

export async function DELETE(_request: Request, context: ShareRouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return unauthorizedResponse();
  }

  const params = await parseParams(context);
  if (!params) {
    return documentNotFoundResponse();
  }

  const result = await revokeDocumentAccess(
    params.documentId,
    user.id,
    params.shareId,
  );

  if (
    result.status === "editor" ||
    result.status === "viewer" ||
    result.status === "not_found"
  ) {
    return sharingPermissionResponse(result.status);
  }

  if (result.status === "collaborator_not_found") {
    return NextResponse.json({ message: "Collaborator not found." }, { status: 404 });
  }

  return NextResponse.json({ removed: true });
}
