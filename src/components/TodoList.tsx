"use client";

import { useEffect, useState } from "react";
import pb from "@/src/lib/pocketbase";
import type { Todo } from "@/src/types/todo";

type TodoListProps = {
  refreshKey?: number;
  onUpdated?: () => void;
};

type StatusFilter = "all" | "pending" | "completed";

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
        currentTodos.map((todo) =>
          todo.id === todoId ? updatedTodo : todo,
        ),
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
    <section className="flex w-full max-w-md flex-col gap-4" aria-live="polite">
      <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
        Todos
      </h2>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-2 text-sm font-medium text-black dark:text-zinc-50">
          Search todos
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by title or description"
            className="rounded-lg border border-black/[.12] bg-transparent px-3 py-2 font-normal outline-none focus:border-black dark:border-white/[.2] dark:focus:border-white"
          />
        </label>

        <div className="flex flex-wrap gap-2" aria-label="Filter todos">
          {(["all", "pending", "completed"] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              aria-pressed={statusFilter === filter}
              className={`rounded-lg border px-3 py-2 text-sm font-medium capitalize transition-opacity hover:opacity-80 ${
                statusFilter === filter
                  ? "border-foreground bg-foreground text-background"
                  : "border-black/[.12] text-black dark:border-white/[.2] dark:text-zinc-50"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {isLoading && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Loading todos...
        </p>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {deleteError && <p className="text-sm text-red-600">{deleteError}</p>}

      {!isLoading && !error && todos.length === 0 && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No todos yet.
        </p>
      )}

      {!isLoading && !error && todos.length > 0 && filteredTodos.length === 0 && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No matching todos found.
        </p>
      )}

      {!isLoading && !error && filteredTodos.length > 0 && (
        <ul className="flex flex-col gap-3">
          {filteredTodos.map((todo) => (
            <li
              key={todo.id}
              className="rounded-2xl border border-black/[.08] p-4 dark:border-white/[.145]"
            >
              {editingId === todo.id ? (
                <div className="flex flex-col gap-3">
                  <label className="flex flex-col gap-2 text-sm font-medium text-black dark:text-zinc-50">
                    Title
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      disabled={isUpdating}
                      className="rounded-lg border border-black/[.12] bg-transparent px-3 py-2 font-normal outline-none focus:border-black dark:border-white/[.2] dark:focus:border-white"
                    />
                  </label>

                  <label className="flex flex-col gap-2 text-sm font-medium text-black dark:text-zinc-50">
                    Description
                    <textarea
                      value={editDescription}
                      onChange={(event) => setEditDescription(event.target.value)}
                      disabled={isUpdating}
                      rows={3}
                      className="resize-y rounded-lg border border-black/[.12] bg-transparent px-3 py-2 font-normal outline-none focus:border-black dark:border-white/[.2] dark:focus:border-white"
                    />
                  </label>

                  <label className="flex items-center gap-2 text-sm text-black dark:text-zinc-50">
                    <input
                      type="checkbox"
                      checked={editCompleted}
                      onChange={(event) => setEditCompleted(event.target.checked)}
                      disabled={isUpdating}
                    />
                    Completed
                  </label>

                  {updateError && (
                    <p className="text-sm text-red-600">{updateError}</p>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => saveTodo(todo.id)}
                      disabled={isUpdating}
                      className="rounded-lg bg-foreground px-3 py-2 text-sm font-medium text-background transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isUpdating ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={cancelEditing}
                      disabled={isUpdating}
                      className="rounded-lg border border-black/[.12] px-3 py-2 text-sm font-medium text-black dark:border-white/[.2] dark:text-zinc-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-medium text-black dark:text-zinc-50">
                      {todo.title}
                    </h3>
                    <span className="shrink-0 text-sm text-zinc-600 dark:text-zinc-400">
                      {todo.completed ? "Completed" : "Pending"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {todo.description || "No description"}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(todo)}
                      disabled={deletingId !== null}
                      className="rounded-lg border border-black/[.12] px-3 py-2 text-sm font-medium text-black disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/[.2] dark:text-zinc-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTodo(todo)}
                      disabled={deletingId !== null}
                      className="rounded-lg border border-red-600 px-3 py-2 text-sm font-medium text-red-600 transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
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
