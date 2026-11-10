import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/current-user";
import {
  createBlankDocument,
  listAccessibleDocuments,
} from "@/lib/documents/service";
import { unauthorizedResponse } from "@/lib/http/api-responses";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const documents = await listAccessibleDocuments(user.id);
  return NextResponse.json(documents);
}

export async function POST() {
  const user = await getCurrentUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const document = await createBlankDocument(user.id);
  return NextResponse.json({ document }, { status: 201 });
}
