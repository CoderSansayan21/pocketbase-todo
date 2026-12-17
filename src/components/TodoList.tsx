"use client";

import { useEffect, useState } from "react";
import pb from "@/src/lib/pocketbase";
import type { Todo } from "@/src/types/todo";

type TodoListProps = {
  refreshKey?: number;
  onUpdated?: () => void;
};

type StatusFilter = "all" | "pending" | "completed";

const filterOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
];

export default function TodoList({ refreshKey = 0, onUpdated }: TodoListProps) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCompleted, setEditCompleted] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  useEffect(() => {
    let isCurrent = true;

    async function fetchTodos() {
      setIsLoading(true);
      setError(null);

      try {
        const records = await pb.collection("todos").getFullList<Todo>({
          sort: "-created",
        });

        if (isCurrent) {
          setTodos(records);
        }
      } catch (requestError) {
        if (isCurrent) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load todos. Please try again.",
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    fetchTodos();

    return () => {
      isCurrent = false;
    };
  }, [refreshKey]);

  function startEditing(todo: Todo) {
    setEditingId(todo.id);
    setEditTitle(todo.title);
    setEditDescription(todo.description);
    setEditCompleted(todo.completed);
    setUpdateError(null);
  }

  function cancelEditing() {
    setEditingId(null);
    setUpdateError(null);
  }

  async function saveTodo(todoId: string) {
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setUpdateError("A title is required.");
      return;
    }

    setIsUpdating(true);
    setUpdateError(null);

    try {
      const updatedTodo = await pb.collection("todos").update<Todo>(todoId, {
        title: trimmedTitle,
        description: editDescription.trim(),
        completed: editCompleted,
      });

      setTodos((currentTodos) =>
        currentTodos.map((todo) => (todo.id === todoId ? updatedTodo : todo)),
      );
      setEditingId(null);
      onUpdated?.();
    } catch (requestError) {
      setUpdateError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update the todo. Please try again.",
      );
    } finally {
      setIsUpdating(false);
    }
  }

  async function deleteTodo(todo: Todo) {
    if (!window.confirm(`Delete "${todo.title}"?`)) {
      return;
    }

    setDeletingId(todo.id);
    setDeleteError(null);

    try {
      await pb.collection("todos").delete(todo.id);
      setTodos((currentTodos) =>
        currentTodos.filter((currentTodo) => currentTodo.id !== todo.id),
      );
      onUpdated?.();
    } catch (requestError) {
      setDeleteError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to delete the todo. Please try again.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredTodos = todos.filter((todo) => {
    const matchesSearch =
      !normalizedSearch ||
      todo.title.toLowerCase().includes(normalizedSearch) ||
      todo.description.toLowerCase().includes(normalizedSearch);
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "completed" && todo.completed) ||
      (statusFilter === "pending" && !todo.completed);

    return matchesSearch && matchesStatus;
  });

  return (
    <section className="min-w-0 space-y-5" aria-live="polite">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-400">
            Overview
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
            Your todos
          </h2>
        </div>
        {!isLoading && !error && todos.length > 0 && (
          <span className="text-sm text-slate-500">
            {todos.length} {todos.length === 1 ? "task" : "tasks"}
          </span>
        )}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-xl shadow-black/10 sm:p-5">
        <label className="flex flex-col gap-2 text-sm font-medium text-slate-200">
          Search todos
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-500" aria-hidden="true">
              ⌕
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by title or description"
              className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/70 py-2 pl-9 pr-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15"
            />
          </div>
        </label>

        <div className="mt-4 flex flex-wrap gap-2" aria-label="Filter todos">
          {filterOptions.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setStatusFilter(filter.value)}
              aria-pressed={statusFilter === filter.value}
              className={`min-h-10 rounded-lg border px-3.5 text-sm font-medium transition focus:outline-none focus:ring-4 focus:ring-indigo-400/20 ${
                statusFilter === filter.value
                  ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
                  : "border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-200"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-400">
          <div className="mb-3 h-3 w-24 animate-pulse rounded bg-slate-800" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-slate-800" />
          <p className="mt-4">Loading your todos...</p>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </p>
      )}

      {deleteError && (
        <p role="alert" className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {deleteError}
        </p>
      )}

      {!isLoading && !error && todos.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/30 px-5 py-10 text-center">
          <p className="text-base font-medium text-slate-200">No todos yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Create your first task to get started.
          </p>
        </div>
      )}

      {!isLoading && !error && todos.length > 0 && filteredTodos.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/30 px-5 py-10 text-center">
          <p className="text-base font-medium text-slate-200">
            No matching todos
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try a different search or status filter.
          </p>
        </div>
      )}

      {!isLoading && !error && filteredTodos.length > 0 && (
        <ul className="grid gap-3" aria-label="Todo items">
          {filteredTodos.map((todo) => (
            <li
              key={todo.id}
              className="group rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg shadow-black/5 transition hover:border-slate-700 sm:p-5"
            >
              {editingId === todo.id ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-400">
                      Edit task
                    </p>
                    <span className="text-xs text-slate-500">Editing</span>
                  </div>

                  <label className="flex flex-col gap-2 text-sm font-medium text-slate-200">
                    Title
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      disabled={isUpdating}
                      className="min-h-11 rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 text-sm text-white outline-none transition hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15 disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </label>

                  <label className="flex flex-col gap-2 text-sm font-medium text-slate-200">
                    Description
                    <textarea
                      value={editDescription}
                      onChange={(event) => setEditDescription(event.target.value)}
                      disabled={isUpdating}
                      rows={3}
                      className="resize-y rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-3 text-sm text-white outline-none transition hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15 disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </label>

                  <label className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/40 px-3.5 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      checked={editCompleted}
                      onChange={(event) => setEditCompleted(event.target.checked)}
                      disabled={isUpdating}
                      className="size-4 accent-indigo-500"
                    />
                    Mark as completed
                  </label>

                  {updateError && (
                    <p role="alert" className="text-sm text-rose-300">{updateError}</p>
                  )}

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => saveTodo(todo.id)}
                      disabled={isUpdating}
                      className="min-h-10 rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white transition hover:bg-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-400/25 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
                    >
                      {isUpdating ? "Saving..." : "Save changes"}
                    </button>
                    <button
                      type="button"
                      onClick={cancelEditing}
                      disabled={isUpdating}
                      className="min-h-10 rounded-xl border border-slate-700 px-4 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:text-white focus:outline-none focus:ring-4 focus:ring-indigo-400/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h3 className="break-words text-base font-semibold text-white">
                        {todo.title}
                      </h3>
                      <p className="mt-2 break-words text-sm leading-6 text-slate-400">
                        {todo.description || "No description provided."}
                      </p>
                    </div>
                    <span
                      className={`inline-flex w-fit shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-medium ${
                        todo.completed
                          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                          : "border-amber-500/20 bg-amber-500/10 text-amber-300"
                      }`}
                    >
                      {todo.completed ? "Completed" : "Pending"}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-col gap-2 border-t border-slate-800 pt-4 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => startEditing(todo)}
                      disabled={deletingId !== null}
                      className="min-h-10 rounded-xl border border-slate-700 px-4 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:text-white focus:outline-none focus:ring-4 focus:ring-indigo-400/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTodo(todo)}
                      disabled={deletingId !== null}
                      className="min-h-10 rounded-xl border border-rose-500/30 px-4 text-sm font-medium text-rose-300 transition hover:border-rose-400/60 hover:bg-rose-500/10 focus:outline-none focus:ring-4 focus:ring-rose-400/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === todo.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
