import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/current-user";
import {
  deleteOwnedDocument,
  getAccessibleDocument,
  updateAccessibleDocument,
} from "@/lib/documents/service";
import {
  documentNotFoundResponse,
  forbiddenResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from "@/lib/http/api-responses";
import {
  documentIdSchema,
  documentUpdateSchema,
} from "@/lib/validation/documents";

type DocumentRouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: DocumentRouteContext) {
  const user = await getCurrentUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const parsedId = documentIdSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return documentNotFoundResponse();
  }

  const document = await getAccessibleDocument(parsedId.data, user.id);
  if (!document) {
    return documentNotFoundResponse();
  }

  return NextResponse.json({
    document,
  });
}

export async function PATCH(request: Request, context: DocumentRouteContext) {
  const user = await getCurrentUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const parsedId = documentIdSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return documentNotFoundResponse();
  }

  const requestBody: unknown = await request.json().catch(() => null);
  const parsedBody = documentUpdateSchema.safeParse(requestBody);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  const result = await updateAccessibleDocument(
    parsedId.data,
    user.id,
    parsedBody.data,
  );

  if (result.status === "not_found") {
    return documentNotFoundResponse();
  }

  if (result.status === "forbidden") {
    return forbiddenResponse("View-only access does not allow document changes.");
  }

  return NextResponse.json({
    document: result.document,
  });
}

export async function DELETE(_request: Request, context: DocumentRouteContext) {
  const user = await getCurrentUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const parsedId = documentIdSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return documentNotFoundResponse();
  }

  const result = await deleteOwnedDocument(parsedId.data, user.id);

  if (result.status === "not_found") {
    return documentNotFoundResponse();
  }

  if (result.status === "forbidden") {
    return forbiddenResponse("Only the document owner can delete it.");
  }

  return NextResponse.json({ deleted: true });
}
