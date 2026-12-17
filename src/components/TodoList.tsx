"use client";

import { useEffect, useRef, useState } from "react";
import pb from "@/src/lib/pocketbase";
import type {
  Todo,
  TodoPriority,
  TodoStatus,
} from "@/src/types/todo";

type TodoListProps = {
  refreshKey?: number;
  onUpdated?: (message: string) => void;
};

type StatusFilter = "all" | TodoStatus;
type PriorityFilter = "all" | TodoPriority;

const statusOptions: { value: TodoStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

const priorityOptions: { value: TodoPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

function isTodoStatus(value: unknown): value is TodoStatus {
  return value === "pending" || value === "in_progress" || value === "completed";
}

function isTodoPriority(value: unknown): value is TodoPriority {
  return value === "low" || value === "medium" || value === "high";
}

function normalizeTodo(record: Todo): Todo {
  const recordStatus = (record as Partial<Todo>).status;
  const status = isTodoStatus(recordStatus)
    ? recordStatus
    : record.completed
      ? "completed"
      : "pending";

  return {
    ...record,
    description: record.description ?? "",
    status,
    completed: status === "completed",
    priority: isTodoPriority((record as Partial<Todo>).priority)
      ? (record as Partial<Todo>).priority!
      : "medium",
    due_date:
      typeof (record as Partial<Todo>).due_date === "string"
        ? (record as Partial<Todo>).due_date!.slice(0, 10)
        : "",
  };
}

function getTodayDate() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

function formatDueDate(dueDate: string) {
  if (!dueDate) return "";

  return new Date(`${dueDate}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusLabel(status: TodoStatus) {
  return statusOptions.find((option) => option.value === status)?.label ?? status;
}

export default function TodoList({ refreshKey = 0, onUpdated }: TodoListProps) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editStatus, setEditStatus] = useState<TodoStatus>("pending");
  const [editPriority, setEditPriority] = useState<TodoPriority>("medium");
  const [editDueDate, setEditDueDate] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [completionError, setCompletionError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
  const dueDateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (dueDateInputRef.current) {
      dueDateInputRef.current.min = getTodayDate();
    }
  }, [editingId]);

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
          setTodos(records.map(normalizeTodo));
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
    setEditStatus(todo.status);
    setEditPriority(todo.priority);
    setEditDueDate(todo.due_date);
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

    if (editDueDate && editDueDate < getTodayDate()) {
      setUpdateError("Due date cannot be in the past.");
      return;
    }

    setIsUpdating(true);
    setUpdateError(null);

    try {
      const updatedTodo = await pb.collection("todos").update<Todo>(todoId, {
        title: trimmedTitle,
        description: editDescription.trim(),
        status: editStatus,
        completed: editStatus === "completed",
        priority: editPriority,
        due_date: editDueDate,
      });

      setTodos((currentTodos) =>
        currentTodos.map((todo) =>
          todo.id === todoId ? normalizeTodo(updatedTodo) : todo,
        ),
      );
      setEditingId(null);
      onUpdated?.("Task updated successfully");
    } catch (requestError) {
      setUpdateError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update the task. Please try again.",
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
      onUpdated?.("Task deleted successfully");
    } catch (requestError) {
      setDeleteError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to delete the task. Please try again.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function completeTodo(todo: Todo) {
    if (todo.status === "completed") {
      return;
    }

    setCompletingId(todo.id);
    setCompletionError(null);

    try {
      const completedTodo = await pb.collection("todos").update<Todo>(todo.id, {
        status: "completed",
        completed: true,
      });

      setTodos((currentTodos) =>
        currentTodos.map((currentTodo) =>
          currentTodo.id === todo.id ? normalizeTodo(completedTodo) : currentTodo,
        ),
      );
      onUpdated?.("Task completed successfully");
    } catch (requestError) {
      setCompletionError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to complete the task. Please try again.",
      );
    } finally {
      setCompletingId(null);
    }
  }

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredTodos = todos.filter((todo) => {
    const matchesSearch =
      !normalizedSearch ||
      todo.title.toLowerCase().includes(normalizedSearch) ||
      todo.description.toLowerCase().includes(normalizedSearch);
    const matchesStatus =
      statusFilter === "all" || todo.status === statusFilter;
    const matchesPriority =
      priorityFilter === "all" || todo.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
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
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by title or description"
            className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15"
          />
        </label>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
              Status
            </p>
            <div className="flex flex-wrap gap-2" aria-label="Filter by status">
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                aria-pressed={statusFilter === "all"}
                className={`min-h-10 rounded-lg border px-3 text-sm font-medium transition focus:outline-none focus:ring-4 focus:ring-indigo-400/20 ${
                  statusFilter === "all"
                    ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
                    : "border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-200"
                }`}
              >
                All
              </button>
              {statusOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStatusFilter(option.value)}
                  aria-pressed={statusFilter === option.value}
                  className={`min-h-10 rounded-lg border px-3 text-sm font-medium transition focus:outline-none focus:ring-4 focus:ring-indigo-400/20 ${
                    statusFilter === option.value
                      ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
                      : "border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-200"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex flex-col gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
            Priority
            <select
              value={priorityFilter}
              onChange={(event) =>
                setPriorityFilter(event.target.value as PriorityFilter)
              }
              className="min-h-10 rounded-lg border border-slate-700 bg-slate-950/70 px-3 text-sm font-medium normal-case tracking-normal text-slate-200 outline-none transition hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15"
            >
              <option value="all">All priorities</option>
              {priorityOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label} priority
                </option>
              ))}
            </select>
          </label>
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

      {completionError && (
        <p role="alert" className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {completionError}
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
            Try a different search, status, or priority filter.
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

                  <div className="grid gap-4 sm:grid-cols-3">
                    <label className="flex flex-col gap-2 text-sm font-medium text-slate-200">
                      Status
                      <select
                        value={editStatus}
                        onChange={(event) =>
                          setEditStatus(event.target.value as TodoStatus)
                        }
                        disabled={isUpdating}
                        className="min-h-11 rounded-xl border border-slate-700 bg-slate-950/70 px-3 text-sm text-white outline-none transition hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {statusOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex flex-col gap-2 text-sm font-medium text-slate-200">
                      Priority
                      <select
                        value={editPriority}
                        onChange={(event) =>
                          setEditPriority(event.target.value as TodoPriority)
                        }
                        disabled={isUpdating}
                        className="min-h-11 rounded-xl border border-slate-700 bg-slate-950/70 px-3 text-sm text-white outline-none transition hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {priorityOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex flex-col gap-2 text-sm font-medium text-slate-200">
                      Due date
                      <input
                        type="date"
                        value={editDueDate}
                        ref={dueDateInputRef}
                        onFocus={(event) => {
                          event.currentTarget.min = getTodayDate();
                        }}
                        onChange={(event) => setEditDueDate(event.target.value)}
                        disabled={isUpdating}
                        className="min-h-11 rounded-xl border border-slate-700 bg-slate-950/70 px-3 text-sm text-white outline-none transition hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15 disabled:cursor-not-allowed disabled:opacity-60"
                      />
                    </label>
                  </div>

                  {updateError && (
                    <p role="alert" className="text-sm text-rose-300">
                      {updateError}
                    </p>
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
                        todo.status === "completed"
                          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                          : todo.status === "in_progress"
                            ? "border-sky-500/20 bg-sky-500/10 text-sky-300"
                            : "border-amber-500/20 bg-amber-500/10 text-amber-300"
                      }`}
                    >
                      {statusLabel(todo.status)}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                        todo.priority === "high"
                          ? "border-rose-500/20 bg-rose-500/10 text-rose-300"
                          : todo.priority === "medium"
                            ? "border-violet-500/20 bg-violet-500/10 text-violet-300"
                            : "border-slate-700 bg-slate-800/60 text-slate-400"
                      }`}
                    >
                      {todo.priority.charAt(0).toUpperCase() + todo.priority.slice(1)} priority
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-950/40 px-2.5 py-1 text-xs text-slate-400">
                      <svg
                        aria-hidden="true"
                        className="size-3.5 text-slate-500"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <rect x="3" y="4.5" width="18" height="16" rx="2" />
                        <path d="M16 2.5v4M8 2.5v4M3 9.5h18" />
                      </svg>
                      {todo.due_date
                        ? `Due ${formatDueDate(todo.due_date)}`
                        : "No due date"}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-col gap-2 border-t border-slate-800 pt-4 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => startEditing(todo)}
                      disabled={deletingId !== null || completingId !== null}
                      className="min-h-10 rounded-xl border border-slate-700 px-4 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:text-white focus:outline-none focus:ring-4 focus:ring-indigo-400/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => completeTodo(todo)}
                      disabled={
                        todo.status === "completed" ||
                        deletingId !== null ||
                        completingId !== null
                      }
                      className={`min-h-10 rounded-xl border px-4 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-60 ${
                        todo.status === "completed"
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                          : "border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10"
                      }`}
                    >
                      {todo.status === "completed"
                        ? "Completed"
                        : completingId === todo.id
                          ? "Completing..."
                          : "Complete"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTodo(todo)}
                      disabled={deletingId !== null || completingId !== null}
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
