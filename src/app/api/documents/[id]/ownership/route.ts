import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/current-user";
import {
  documentNotFoundResponse,
  forbiddenResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from "@/lib/http/api-responses";
import { transferDocumentOwnership } from "@/lib/sharing/service";
import { documentIdSchema } from "@/lib/validation/documents";
import { transferOwnershipSchema } from "@/lib/validation/sharing";

type OwnershipRouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: OwnershipRouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return unauthorizedResponse();
  }

  const parsedId = documentIdSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return documentNotFoundResponse();
  }

  const requestBody: unknown = await request.json().catch(() => null);
  const parsedBody = transferOwnershipSchema.safeParse(requestBody);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  const result = await transferDocumentOwnership(
    parsedId.data,
    user.id,
    parsedBody.data.shareId,
  );

  switch (result.status) {
    case "transferred":
      return NextResponse.json({ newOwner: result.newOwner });
    case "editor":
    case "viewer":
    case "ownership_changed":
      return forbiddenResponse(
        "Only the current document owner can transfer ownership.",
      );
    case "not_found":
      return documentNotFoundResponse();
    case "collaborator_not_found":
      return NextResponse.json(
        { message: "Collaborator not found." },
        { status: 404 },
      );
  }
}
