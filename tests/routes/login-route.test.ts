import { beforeEach, describe, expect, it, vi } from "vitest";

const { authSessionMock, bcryptMock, prismaMock } = vi.hoisted(() => ({
  authSessionMock: {
    createSession: vi.fn(),
  },
  bcryptMock: {
    compare: vi.fn(),
  },
  prismaMock: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("@/lib/auth/session", () => authSessionMock);
vi.mock("@/lib/db/prisma", () => ({ prisma: prismaMock }));
vi.mock("bcryptjs", () => bcryptMock);

import { POST } from "@/app/api/auth/login/route";

function loginRequest(body: unknown) {
  return new Request("http://localhost/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("login route response boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns only public user fields after a successful login", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "alice",
      name: "Alice",
      email: "alice@ajaia.dev",
      passwordHash: "secret-hash-that-must-not-leave-the-server",
    });
    bcryptMock.compare.mockResolvedValue(true);

    const response = await POST(
      loginRequest({ email: "alice@ajaia.dev", password: "alice12345" }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      user: { id: "alice", name: "Alice", email: "alice@ajaia.dev" },
    });
    expect(JSON.stringify(body)).not.toContain("passwordHash");
    expect(authSessionMock.createSession).toHaveBeenCalledWith("alice");
  });

  it("uses a generic error for invalid credentials", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    bcryptMock.compare.mockResolvedValue(false);

    const response = await POST(
      loginRequest({ email: "unknown@ajaia.dev", password: "wrongpass" }),
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      message: "The email or password is incorrect.",
    });
    expect(bcryptMock.compare).toHaveBeenCalledWith(
      "wrongpass",
      expect.stringMatching(/^\$2b\$12\$/),
    );
    expect(authSessionMock.createSession).not.toHaveBeenCalled();
  });
});
