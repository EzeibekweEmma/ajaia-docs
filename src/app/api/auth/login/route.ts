import { compare } from "bcryptjs";
import { NextResponse } from "next/server";

import { createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { loginSchema } from "@/lib/validation/auth";

// Keep unknown-email requests on the same bcrypt path as valid accounts so the
// response time does not provide a useful account-enumeration signal.
const INVALID_PASSWORD_HASH =
  "$2b$12$SsrqmntjjOmBaBl8r0gURe5GH9gHpEh4kltFgBdtn4y1IE.gsYMCC";

export async function POST(request: Request) {
  const requestBody: unknown = await request.json().catch(() => null);
  const parsedBody = loginSchema.safeParse(requestBody);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        message: "Check your email and password and try again.",
        errors: parsedBody.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: parsedBody.data.email },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
    },
  });

  const passwordIsValid = await compare(
    parsedBody.data.password,
    user?.passwordHash ?? INVALID_PASSWORD_HASH,
  );

  if (!user || !passwordIsValid) {
    return NextResponse.json(
      { message: "The email or password is incorrect." },
      { status: 401 },
    );
  }

  await createSession(user.id);

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  });
}
