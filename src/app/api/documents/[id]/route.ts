import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/current-user";
import {
  getAccessibleDocument,
  updateAccessibleDocument,
} from "@/lib/documents/service";
import {
  documentNotFoundResponse,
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
    document: {
      ...document,
      access: document.ownerId === user.id ? "owner" : "editor",
    },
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

  const document = await updateAccessibleDocument(
    parsedId.data,
    user.id,
    parsedBody.data,
  );

  if (!document) {
    return documentNotFoundResponse();
  }

  return NextResponse.json({
    document: {
      ...document,
      access: document.ownerId === user.id ? "owner" : "editor",
    },
  });
}
