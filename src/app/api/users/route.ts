import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/current-user";
import { unauthorizedResponse } from "@/lib/http/api-responses";
import { listShareableUsers } from "@/lib/sharing/service";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const users = await listShareableUsers(user.id);
  return NextResponse.json({ users });
}
