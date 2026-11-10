import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DocumentCard } from "@/components/documents/document-card";
import { ShareDialog } from "@/components/sharing/share-dialog";

const { routerRefresh } = vi.hoisted(() => ({ routerRefresh: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: routerRefresh }),
}));

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("ShareDialog", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    routerRefresh.mockClear();
  });

  it("searches registered users and exposes only viewer/editor roles", async () => {
    const bob = { id: "bob", name: "Bob Stone", email: "bob@ajaia.dev" };
    const charlie = {
      id: "charlie",
      name: "Charlie Reed",
      email: "charlie@ajaia.dev",
    };
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      if (url === "/api/users") {
        return jsonResponse({ users: [bob, charlie] });
      }
      if (url === "/api/auth/session") {
        return jsonResponse({
          user: { id: "alice", name: "Alice", email: "alice@ajaia.dev" },
        });
      }
      if (url === "/api/documents/document-1/shares" && init?.method === "POST") {
        return jsonResponse(
          {
            collaborator: {
              id: "share-bob",
              role: "viewer",
              createdAt: "2026-11-10T00:00:00.000Z",
              user: bob,
            },
          },
          201,
        );
      }
      if (url === "/api/documents/document-1/shares") {
        return jsonResponse({
          collaborators: [
            {
              id: "share-charlie",
              role: "editor",
              createdAt: "2026-11-10T00:00:00.000Z",
              user: charlie,
            },
          ],
        });
      }
      if (
        url === "/api/documents/document-1/ownership" &&
        init?.method === "POST"
      ) {
        return jsonResponse({ newOwner: bob });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    render(<ShareDialog documentId="document-1" documentTitle="Team plan" />);
    await user.click(screen.getByRole("button", { name: "Share" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Share “Team plan”")).toBeInTheDocument();
    expect(within(dialog).getByText("Alice (you)")).toBeInTheDocument();
    expect(within(dialog).getByText("Charlie Reed")).toBeInTheDocument();

    const search = within(dialog).getByRole("combobox", {
      name: "Search registered people",
    });
    await user.type(search, "bob");
    await user.click(within(dialog).getByRole("option", { name: /Bob Stone/ }));

    const roleSelect = within(dialog).getByRole("combobox", {
      name: "Access level for Bob Stone",
    });
    expect(within(roleSelect).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Editor",
      "Viewer",
    ]);
    await user.selectOptions(roleSelect, "viewer");
    await user.click(within(dialog).getByRole("button", { name: "Share" }));

    await screen.findByText("Bob Stone now has access.");
    const postCall = fetchMock.mock.calls.find(
      ([input, init]) =>
        String(input) === "/api/documents/document-1/shares" &&
        init?.method === "POST",
    );
    expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
      userId: "bob",
      role: "viewer",
    });

    await user.click(within(dialog).getByRole("button", { name: "viewer" }));
    await user.click(
      within(dialog).getByRole("menuitem", { name: "Transfer ownership" }),
    );
    expect(within(dialog).queryByText(/Commenter/i)).not.toBeInTheDocument();

    const confirmation = await screen.findByRole("dialog", {
      name: "Transfer ownership?",
    });
    expect(
      within(confirmation).getByText(/You will become an editor/i),
    ).toBeInTheDocument();
    await user.click(
      within(confirmation).getByRole("button", { name: "Transfer ownership" }),
    );

    const transferCall = fetchMock.mock.calls.find(
      ([input, init]) =>
        String(input) === "/api/documents/document-1/ownership" &&
        init?.method === "POST",
    );
    expect(JSON.parse(String(transferCall?.[1]?.body))).toEqual({
      shareId: "share-bob",
    });
    expect(routerRefresh).toHaveBeenCalledOnce();
  });

  it("opens the same sharing UI from a dashboard card menu", async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url === "/api/users") {
        return jsonResponse({ users: [] });
      }
      if (url === "/api/auth/session") {
        return jsonResponse({
          user: { id: "alice", name: "Alice", email: "alice@ajaia.dev" },
        });
      }
      if (url === "/api/documents/document-2/shares") {
        return jsonResponse({ collaborators: [] });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    render(
      <DocumentCard
        document={{
          id: "document-2",
          title: "Dashboard document",
          content: { type: "doc", content: [{ type: "paragraph" }] },
          updatedAt: new Date("2026-11-10T00:00:00.000Z"),
          owner: { name: "Alice" },
          access: "owner",
        }}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Actions for Dashboard document" }),
    );
    await user.click(screen.getByRole("menuitem", { name: "Share" }));

    expect(await screen.findByText("Share “Dashboard document”")).toBeInTheDocument();
    expect(screen.getByLabelText("Search registered people")).toBeInTheDocument();
  });
});
