"use client";

import {
  CheckCircle2,
  Eye,
  LoaderCircle,
  Pencil,
  Share2,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

type ShareableUser = {
  id: string;
  name: string;
  email: string;
};

type Collaborator = {
  id: string;
  role: ShareRole;
  createdAt: string;
  user: ShareableUser;
};

type ShareRole = "viewer" | "editor";

type ShareDialogProps = {
  documentId: string;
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

export function ShareDialog({
  documentId,
  triggerVariant = "primary",
}: ShareDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [users, setUsers] = useState<ShareableUser[]>([]);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState<ShareRole>("editor");
  const [managingShareId, setManagingShareId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const sharedUserIds = useMemo(
    () => new Set(collaborators.map((collaborator) => collaborator.user.id)),
    [collaborators],
  );
  const availableUsers = users.filter((user) => !sharedUserIds.has(user.id));

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const controller = new AbortController();

    async function loadSharingData() {
      setIsLoading(true);
      setError(null);
      setSuccess(null);

      try {
        const [usersResponse, collaboratorsResponse] = await Promise.all([
          fetch("/api/users", { signal: controller.signal }),
          fetch(`/api/documents/${documentId}/shares`, {
            signal: controller.signal,
          }),
        ]);

        if (!usersResponse.ok) {
          throw new Error(
            await getResponseMessage(usersResponse, "Could not load users."),
          );
        }

        if (!collaboratorsResponse.ok) {
          throw new Error(
            await getResponseMessage(
              collaboratorsResponse,
              "Could not load collaborators.",
            ),
          );
        }

        const usersBody = (await usersResponse.json()) as {
          users: ShareableUser[];
        };
        const collaboratorsBody = (await collaboratorsResponse.json()) as {
          collaborators: Collaborator[];
        };

        setUsers(usersBody.users);
        setCollaborators(collaboratorsBody.collaborators);
        setSelectedUserId("");
        setSelectedRole("editor");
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

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      controller.abort();
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [documentId, isOpen]);

  async function handleShare() {
    if (!selectedUserId || isSharing) {
      return;
    }

    setIsSharing(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedUserId, role: selectedRole }),
      });

      if (!response.ok) {
        throw new Error(
          await getResponseMessage(response, "Could not share the document."),
        );
      }

      const body = (await response.json()) as {
        collaborator: Collaborator;
      };
      setCollaborators((current) => [...current, body.collaborator]);
      setSelectedUserId("");
      setSuccess(
        `${body.collaborator.user.name} now has ${body.collaborator.role} access.`,
      );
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
            <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
                <div>
                  <h2
                    className="text-lg font-bold text-slate-950"
                    id="share-dialog-title"
                  >
                    Share document
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Choose whether teammates can only view or can also edit.
                  </p>
                </div>
                <button
                  aria-label="Close sharing dialog"
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-4 focus:ring-indigo-100"
                  onClick={() => setIsOpen(false)}
                  ref={closeButtonRef}
                  type="button"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>

              <div className="space-y-5 px-5 py-5 sm:px-6">
                {isLoading ? (
                  <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500">
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-5 animate-spin"
                    />
                    Loading sharing details…
                  </div>
                ) : (
                  <>
                    <div>
                      <label
                        className="mb-2 block text-sm font-semibold text-slate-800"
                        htmlFor="share-user"
                      >
                        Add a person
                      </label>
                      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_auto]">
                        <select
                          className="h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-100 disabled:text-slate-500"
                          disabled={availableUsers.length === 0 || isSharing}
                          id="share-user"
                          onChange={(event) => {
                            setSelectedUserId(event.target.value);
                            setError(null);
                            setSuccess(null);
                          }}
                          value={selectedUserId}
                        >
                          <option value="">
                            {availableUsers.length === 0
                              ? "Everyone already has access"
                              : "Select a teammate"}
                          </option>
                          {availableUsers.map((user) => (
                            <option key={user.id} value={user.id}>
                              {user.name} — {user.email}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Access level"
                          className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-100"
                          disabled={availableUsers.length === 0 || isSharing}
                          onChange={(event) =>
                            setSelectedRole(event.target.value as ShareRole)
                          }
                          value={selectedRole}
                        >
                          <option value="editor">Can edit</option>
                          <option value="viewer">Can view</option>
                        </select>
                        <button
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-300"
                          disabled={!selectedUserId || isSharing}
                          onClick={() => void handleShare()}
                          type="button"
                        >
                          {isSharing ? (
                            <LoaderCircle
                              aria-hidden="true"
                              className="size-4 animate-spin"
                            />
                          ) : (
                            <UserPlus aria-hidden="true" className="size-4" />
                          )}
                          {isSharing ? "Sharing…" : "Grant access"}
                        </button>
                      </div>
                    </div>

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

                    <section aria-labelledby="collaborators-title">
                      <div className="mb-3 flex items-center gap-2">
                        <Users
                          aria-hidden="true"
                          className="size-4 text-slate-500"
                        />
                        <h3
                          className="text-sm font-semibold text-slate-800"
                          id="collaborators-title"
                        >
                          People with access
                        </h3>
                      </div>
                      {collaborators.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
                          This document has not been shared yet.
                        </div>
                      ) : (
                        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                          {collaborators.map((collaborator) => (
                            <li
                              className="flex items-center gap-3 px-3 py-3"
                              key={collaborator.id}
                            >
                              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-50 text-sm font-bold text-indigo-700">
                                {collaborator.user.name.charAt(0).toUpperCase()}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-slate-900">
                                  {collaborator.user.name}
                                </span>
                                <span className="block truncate text-xs text-slate-500">
                                  {collaborator.user.email}
                                </span>
                              </span>
                              <select
                                aria-label={`Access level for ${collaborator.user.name}`}
                                className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:opacity-50"
                                disabled={managingShareId === collaborator.id}
                                onChange={(event) =>
                                  void handleRoleChange(
                                    collaborator,
                                    event.target.value as ShareRole,
                                  )
                                }
                                value={collaborator.role}
                              >
                                <option value="editor">Can edit</option>
                                <option value="viewer">Can view</option>
                              </select>
                              <span
                                className="hidden text-slate-400 sm:inline-flex"
                                title={
                                  collaborator.role === "editor"
                                    ? "Can edit"
                                    : "View only"
                                }
                              >
                                {collaborator.role === "editor" ? (
                                  <Pencil aria-hidden="true" className="size-4" />
                                ) : (
                                  <Eye aria-hidden="true" className="size-4" />
                                )}
                              </span>
                              <button
                                aria-label={`Remove access for ${collaborator.user.name}`}
                                className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-100 disabled:opacity-40"
                                disabled={managingShareId === collaborator.id}
                                onClick={() => void handleRemove(collaborator)}
                                title="Remove access"
                                type="button"
                              >
                                {managingShareId === collaborator.id ? (
                                  <LoaderCircle
                                    aria-hidden="true"
                                    className="size-4 animate-spin"
                                  />
                                ) : (
                                  <Trash2 aria-hidden="true" className="size-4" />
                                )}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
