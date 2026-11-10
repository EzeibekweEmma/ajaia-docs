import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/current-user";
import { parseImportedFile, ImportFileError } from "@/lib/documents/import";
import { createImportedDocument } from "@/lib/documents/service";
import { unauthorizedResponse } from "@/lib/http/api-responses";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return unauthorizedResponse();
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { message: "Send the file as multipart form data." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { message: "Choose a file to import." },
      { status: 400 },
    );
  }

  try {
    const imported = await parseImportedFile(file);
    const document = await createImportedDocument(
      user.id,
      imported.title,
      imported.content,
    );

    return NextResponse.json(
      { document, format: imported.format },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof ImportFileError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }

    throw error;
  }
}
