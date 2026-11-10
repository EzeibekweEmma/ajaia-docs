"use client";

import {
  Check,
  CheckCircle2,
  ChevronDown,
  Crown,
  Eye,
  LoaderCircle,
  Pencil,
  Search,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

type ShareableUser = {
  id: string;
  name: string;
  email: string;
};

type ShareRole = "viewer" | "editor";

type Collaborator = {
  id: string;
  role: ShareRole;
  createdAt: string;
  user: ShareableUser;
};

type ShareDialogProps = {
  documentId: string;
  documentTitle?: string;
  triggerVariant?: "primary" | "menu";
};

async function getResponseMessage(response: Response, fallback: string) {
  const body: unknown = await response.json().catch(() => null);
  if (
    body &&
    typeof body === "object" &&
    "message" in body &&
    typeof body.message === "string"
  ) {
    return body.message;
  }
  return fallback;
}

function UserAvatar({ user }: { user: ShareableUser }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
      {user.name.charAt(0).toUpperCase()}
    </span>
  );
}

export function ShareDialog({
  documentId,
  documentTitle = "document",
  triggerVariant = "primary",
}: ShareDialogProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [users, setUsers] = useState<ShareableUser[]>([]);
  const [currentUser, setCurrentUser] = useState<ShareableUser | null>(null);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [query, setQuery] = useState("");
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState<ShareRole>("editor");
  const [roleMenuId, setRoleMenuId] = useState<string | null>(null);
  const [managingShareId, setManagingShareId] = useState<string | null>(null);
  const [transferCandidate, setTransferCandidate] =
    useState<Collaborator | null>(null);
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const roleMenuRef = useRef<HTMLDivElement>(null);
  const transferConfirmButtonRef = useRef<HTMLButtonElement>(null);

  const sharedUserIds = useMemo(
    () => new Set(collaborators.map((collaborator) => collaborator.user.id)),
    [collaborators],
  );
  const availableUsers = useMemo(
    () => users.filter((user) => !sharedUserIds.has(user.id)),
    [sharedUserIds, users],
  );
  const filteredUsers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return availableUsers;
    }
    return availableUsers.filter(
      (user) =>
        user.name.toLowerCase().includes(normalizedQuery) ||
        user.email.toLowerCase().includes(normalizedQuery),
    );
  }, [availableUsers, query]);
  const selectedUser = users.find((user) => user.id === selectedUserId) ?? null;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const controller = new AbortController();

    async function loadSharingData() {
      setIsLoading(true);
      setError(null);
      setSuccess(null);
      setQuery("");
      setSelectedUserId("");
      setSelectedRole("editor");
      setRoleMenuId(null);
      setTransferCandidate(null);
      setTransferError(null);

      try {
        const [usersResponse, collaboratorsResponse, sessionResponse] =
          await Promise.all([
            fetch("/api/users", { signal: controller.signal }),
            fetch(`/api/documents/${documentId}/shares`, {
              signal: controller.signal,
            }),
            fetch("/api/auth/session", { signal: controller.signal }),
          ]);

        if (!usersResponse.ok || !sessionResponse.ok) {
          throw new Error("Could not load registered people.");
        }
        if (!collaboratorsResponse.ok) {
          throw new Error(
            await getResponseMessage(
              collaboratorsResponse,
              "Could not load people with access.",
            ),
          );
        }

        const usersBody = (await usersResponse.json()) as {
          users: ShareableUser[];
        };
        const collaboratorsBody = (await collaboratorsResponse.json()) as {
          collaborators: Collaborator[];
        };
        const sessionBody = (await sessionResponse.json()) as {
          user: ShareableUser;
        };

        setUsers(usersBody.users);
        setCollaborators(collaboratorsBody.collaborators);
        setCurrentUser(sessionBody.user);
        requestAnimationFrame(() => closeButtonRef.current?.focus());
      } catch (loadError) {
        if (loadError instanceof Error && loadError.name !== "AbortError") {
          setError(loadError.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadSharingData();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      controller.abort();
      document.body.style.overflow = previousOverflow;
    };
  }, [documentId, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || isTransferring) {
        return;
      }

      if (transferCandidate) {
        setTransferCandidate(null);
        setTransferError(null);
      } else {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isTransferring, transferCandidate]);

  useEffect(() => {
    if (transferCandidate) {
      requestAnimationFrame(() => transferConfirmButtonRef.current?.focus());
    }
  }, [transferCandidate]);

  useEffect(() => {
    if (!roleMenuId) {
      return;
    }

    function closeRoleMenu(event: PointerEvent) {
      if (!roleMenuRef.current?.contains(event.target as Node)) {
        setRoleMenuId(null);
      }
    }

    document.addEventListener("pointerdown", closeRoleMenu);
    return () => document.removeEventListener("pointerdown", closeRoleMenu);
  }, [roleMenuId]);

  async function handleShare() {
    if (!selectedUser || isSharing) {
      return;
    }

    setIsSharing(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedUser.id, role: selectedRole }),
      });

      if (!response.ok) {
        throw new Error(
          await getResponseMessage(response, "Could not share the document."),
        );
      }

      const body = (await response.json()) as { collaborator: Collaborator };
      setCollaborators((current) => [...current, body.collaborator]);
      setSelectedUserId("");
      setSelectedRole("editor");
      setQuery("");
      setSuccess(`${body.collaborator.user.name} now has access.`);
    } catch (shareError) {
      setError(
        shareError instanceof Error
          ? shareError.message
          : "Could not share the document.",
      );
    } finally {
      setIsSharing(false);
    }
  }

  async function handleRoleChange(collaborator: Collaborator, role: ShareRole) {
    setRoleMenuId(null);
    if (role === collaborator.role) {
      return;
    }

    setManagingShareId(collaborator.id);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(
        `/api/documents/${documentId}/shares/${collaborator.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role }),
        },
      );

      if (!response.ok) {
        throw new Error(
          await getResponseMessage(response, "Could not change access."),
        );
      }

      const body = (await response.json()) as { collaborator: Collaborator };
      setCollaborators((current) =>
        current.map((item) =>
          item.id === body.collaborator.id ? body.collaborator : item,
        ),
      );
      setSuccess(`${collaborator.user.name} now has ${role} access.`);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Could not change access.",
      );
    } finally {
      setManagingShareId(null);
    }
  }

  async function handleRemove(collaborator: Collaborator) {
    setRoleMenuId(null);
    if (!window.confirm(`Remove ${collaborator.user.name}'s access?`)) {
      return;
    }

    setManagingShareId(collaborator.id);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(
        `/api/documents/${documentId}/shares/${collaborator.id}`,
        { method: "DELETE" },
      );

      if (!response.ok) {
        throw new Error(
          await getResponseMessage(response, "Could not remove access."),
        );
      }

      setCollaborators((current) =>
        current.filter((item) => item.id !== collaborator.id),
      );
      setSuccess(`${collaborator.user.name}'s access was removed.`);
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Could not remove access.",
      );
    } finally {
      setManagingShareId(null);
    }
  }

  async function handleTransferOwnership() {
    if (!transferCandidate || isTransferring) {
      return;
    }

    setIsTransferring(true);
    setTransferError(null);

    try {
      const response = await fetch(`/api/documents/${documentId}/ownership`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shareId: transferCandidate.id }),
      });

      if (!response.ok) {
        throw new Error(
          await getResponseMessage(response, "Could not transfer ownership."),
        );
      }

      setTransferCandidate(null);
      setIsOpen(false);
      router.refresh();
    } catch (transferOwnershipError) {
      setTransferError(
        transferOwnershipError instanceof Error
          ? transferOwnershipError.message
          : "Could not transfer ownership.",
      );
    } finally {
      setIsTransferring(false);
    }
  }

  return (
    <>
      <button
        className={
          triggerVariant === "menu"
            ? "flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-950 focus:bg-slate-50 focus:outline-none"
            : "inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-100"
        }
        onClick={() => setIsOpen(true)}
        role={triggerVariant === "menu" ? "menuitem" : undefined}
        type="button"
      >
        <Share2 aria-hidden="true" className="size-4" />
        <span className={triggerVariant === "menu" ? "inline" : "hidden sm:inline"}>
          Share
        </span>
      </button>

      {isOpen &&
        createPortal(
          <div
            aria-busy={isLoading}
            aria-labelledby="share-dialog-title"
            aria-modal="true"
            className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setIsOpen(false);
              }
            }}
            role="dialog"
          >
            <div className="max-h-[calc(100vh-2rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="flex items-center justify-between gap-4 px-5 pb-3 pt-5 sm:px-7 sm:pt-6">
                <h2
                  className="min-w-0 truncate text-xl font-semibold text-slate-950 sm:text-2xl"
                  id="share-dialog-title"
                >
                  Share “{documentTitle}”
                </h2>
                <button
                  aria-label="Close sharing dialog"
                  className="grid size-10 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-4 focus:ring-indigo-100"
                  onClick={() => setIsOpen(false)}
                  ref={closeButtonRef}
                  type="button"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>

              <div className="space-y-5 px-5 pb-5 sm:px-7">
                {isLoading ? (
                  <div
                    className="flex min-h-64 items-center justify-center gap-2 text-sm text-slate-500"
                    role="status"
                  >
                    <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
                    Loading sharing details…
                  </div>
                ) : (
                  <>
                    <div
                      className="relative"
                      onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) {
                          setIsPickerOpen(false);
                        }
                      }}
                    >
                      <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute left-4 top-4 z-10 size-5 text-slate-400"
                      />
                      <input
                        aria-label="Search registered people"
                        aria-autocomplete="list"
                        aria-controls="registered-people-results"
                        aria-expanded={isPickerOpen}
                        className="h-13 w-full rounded-xl border border-slate-300 bg-white pl-12 pr-4 text-base text-slate-950 outline-none transition placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        onChange={(event) => {
                          setQuery(event.target.value);
                          setSelectedUserId("");
                          setIsPickerOpen(true);
                          setError(null);
                        }}
                        onFocus={() => setIsPickerOpen(true)}
                        placeholder="Search registered people by name or email"
                        role="combobox"
                        value={query}
                      />

                      {isPickerOpen && (
                        <div
                          className="absolute inset-x-0 top-14 z-30 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white py-2 shadow-2xl"
                          id="registered-people-results"
                          role="listbox"
                        >
                          {filteredUsers.length > 0 ? (
                            filteredUsers.map((user) => (
                              <button
                                aria-selected={selectedUserId === user.id}
                                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-none"
                                key={user.id}
                                onClick={() => {
                                  setSelectedUserId(user.id);
                                  setQuery("");
                                  setIsPickerOpen(false);
                                  setSuccess(null);
                                }}
                                role="option"
                                type="button"
                              >
                                <UserAvatar user={user} />
                                <span className="min-w-0">
                                  <span className="block truncate text-sm font-semibold text-slate-900">
                                    {user.name}
                                  </span>
                                  <span className="block truncate text-sm text-slate-500">
                                    {user.email}
                                  </span>
                                </span>
                              </button>
                            ))
                          ) : (
                            <p className="px-4 py-6 text-center text-sm text-slate-500">
                              {availableUsers.length === 0
                                ? "Everyone registered already has access."
                                : "No registered people match your search."}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {selectedUser && (
                      <div className="flex flex-col gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-3 sm:flex-row sm:items-center">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <UserAvatar user={selectedUser} />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-slate-900">
                              {selectedUser.name}
                            </span>
                            <span className="block truncate text-xs text-slate-600">
                              {selectedUser.email}
                            </span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Access level for ${selectedUser.name}`}
                            className="h-10 rounded-lg border border-indigo-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                            disabled={isSharing}
                            onChange={(event) =>
                              setSelectedRole(event.target.value as ShareRole)
                            }
                            value={selectedRole}
                          >
                            <option value="editor">Editor</option>
                            <option value="viewer">Viewer</option>
                          </select>
                          <button
                            className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                            disabled={isSharing}
                            onClick={() => void handleShare()}
                            type="button"
                          >
                            {isSharing && (
                              <LoaderCircle
                                aria-hidden="true"
                                className="size-4 animate-spin"
                              />
                            )}
                            {isSharing ? "Sharing…" : "Share"}
                          </button>
                          <button
                            aria-label={`Clear ${selectedUser.name}`}
                            className="grid size-9 place-items-center rounded-full text-slate-500 hover:bg-white"
                            disabled={isSharing}
                            onClick={() => setSelectedUserId("")}
                            type="button"
                          >
                            <X aria-hidden="true" className="size-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {error && (
                      <p
                        className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                        role="alert"
                      >
                        {error}
                      </p>
                    )}
                    {success && (
                      <p
                        className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
                        role="status"
                      >
                        <CheckCircle2 aria-hidden="true" className="size-4" />
                        {success}
                      </p>
                    )}

                    <section aria-labelledby="people-with-access-title">
                      <h3
                        className="mb-3 text-base font-semibold text-slate-900"
                        id="people-with-access-title"
                      >
                        People with access
                      </h3>
                      <ul className="space-y-1">
                        {currentUser && (
                          <li className="flex items-center gap-3 rounded-xl px-2 py-2.5">
                            <UserAvatar user={currentUser} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-slate-900">
                                {currentUser.name} (you)
                              </span>
                              <span className="block truncate text-xs text-slate-500">
                                {currentUser.email}
                              </span>
                            </span>
                            <span className="text-sm font-medium text-slate-400">Owner</span>
                          </li>
                        )}

                        {collaborators.map((collaborator) => (
                          <li
                            className="relative flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-slate-50"
                            key={collaborator.id}
                          >
                            <UserAvatar user={collaborator.user} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-slate-900">
                                {collaborator.user.name}
                              </span>
                              <span className="block truncate text-xs text-slate-500">
                                {collaborator.user.email}
                              </span>
                            </span>
                            <button
                              aria-expanded={roleMenuId === collaborator.id}
                              aria-haspopup="menu"
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium capitalize text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                              disabled={managingShareId === collaborator.id}
                              onPointerDown={(event) => event.stopPropagation()}
                              onClick={() =>
                                setRoleMenuId((current) =>
                                  current === collaborator.id ? null : collaborator.id,
                                )
                              }
                              type="button"
                            >
                              {managingShareId === collaborator.id ? (
                                <LoaderCircle
                                  aria-hidden="true"
                                  className="size-4 animate-spin"
                                />
                              ) : (
                                <>
                                  {collaborator.role}
                                  <ChevronDown aria-hidden="true" className="size-4" />
                                </>
                              )}
                            </button>

                            {roleMenuId === collaborator.id && (
                              <div
                                className="absolute right-0 top-12 z-40 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white py-2 shadow-2xl"
                                ref={roleMenuRef}
                                role="menu"
                              >
                                <button
                                  className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-slate-50"
                                  onClick={() =>
                                    void handleRoleChange(collaborator, "viewer")
                                  }
                                  role="menuitem"
                                  type="button"
                                >
                                  <span className="mt-0.5 w-5 text-indigo-600">
                                    {collaborator.role === "viewer" && (
                                      <Check aria-hidden="true" className="size-5" />
                                    )}
                                  </span>
                                  <Eye aria-hidden="true" className="mt-0.5 size-4 text-slate-500" />
                                  <span>
                                    <span className="block text-sm font-medium text-slate-900">
                                      Viewer
                                    </span>
                                    <span className="block text-xs text-slate-500">
                                      Can open and read
                                    </span>
                                  </span>
                                </button>
                                <button
                                  className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-slate-50"
                                  onClick={() =>
                                    void handleRoleChange(collaborator, "editor")
                                  }
                                  role="menuitem"
                                  type="button"
                                >
                                  <span className="mt-0.5 w-5 text-indigo-600">
                                    {collaborator.role === "editor" && (
                                      <Check aria-hidden="true" className="size-5" />
                                    )}
                                  </span>
                                  <Pencil
                                    aria-hidden="true"
                                    className="mt-0.5 size-4 text-slate-500"
                                  />
                                  <span>
                                    <span className="block text-sm font-medium text-slate-900">
                                      Editor
                                    </span>
                                    <span className="block text-xs text-slate-500">
                                      Can rename and edit
                                    </span>
                                  </span>
                                </button>
                                <div className="my-2 border-t border-slate-200" />
                                <button
                                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-slate-700 hover:bg-slate-50"
                                  onClick={() => {
                                    setRoleMenuId(null);
                                    setTransferError(null);
                                    setTransferCandidate(collaborator);
                                  }}
                                  role="menuitem"
                                  type="button"
                                >
                                  <Crown aria-hidden="true" className="size-4" />
                                  <span className="text-sm font-medium">
                                    Transfer ownership
                                  </span>
                                </button>
                                <button
                                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                                  onClick={() => void handleRemove(collaborator)}
                                  role="menuitem"
                                  type="button"
                                >
                                  <Trash2 aria-hidden="true" className="size-4" />
                                  Remove access
                                </button>
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  </>
                )}
              </div>

              <div className="flex justify-end border-t border-slate-100 px-5 py-4 sm:px-7">
                <button
                  className="h-10 rounded-full bg-indigo-600 px-6 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-100"
                  onClick={() => setIsOpen(false)}
                  type="button"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {transferCandidate &&
        createPortal(
          <div
            aria-labelledby="transfer-ownership-title"
            aria-modal="true"
            className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !isTransferring) {
                setTransferCandidate(null);
                setTransferError(null);
              }
            }}
            role="dialog"
          >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
              <div className="mb-4 grid size-11 place-items-center rounded-full bg-amber-100 text-amber-700">
                <Crown aria-hidden="true" className="size-5" />
              </div>
              <h2
                className="text-xl font-semibold text-slate-950"
                id="transfer-ownership-title"
              >
                Transfer ownership?
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {transferCandidate.user.name} will become the owner of “
                {documentTitle}”. You will become an editor and can continue to
                open and edit the document, but only the new owner can manage
                access.
              </p>

              {transferError && (
                <p
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                  role="alert"
                >
                  {transferError}
                </p>
              )}

              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  className="h-10 rounded-lg px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                  disabled={isTransferring}
                  onClick={() => {
                    setTransferCandidate(null);
                    setTransferError(null);
                  }}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  aria-busy={isTransferring}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  disabled={isTransferring}
                  onClick={() => void handleTransferOwnership()}
                  ref={transferConfirmButtonRef}
                  type="button"
                >
                  {isTransferring && (
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                  )}
                  {isTransferring ? "Transferring…" : "Transfer ownership"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
