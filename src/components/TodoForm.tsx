"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import pb from "@/src/lib/pocketbase";
import type { Todo, TodoPriority, TodoStatus } from "@/src/types/todo";

type TodoFormProps = {
  onCreated?: () => void;
};

const priorityOptions: { value: TodoPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const statusOptions: { value: TodoStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

function getTodayDate() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

export default function TodoForm({ onCreated }: TodoFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TodoStatus>("pending");
  const [priority, setPriority] = useState<TodoPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const dueDateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (dueDateInputRef.current) {
      dueDateInputRef.current.min = getTodayDate();
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFeedback({ type: "error", message: "A title is required." });
      return;
    }

    if (dueDate && dueDate < getTodayDate()) {
      setFeedback({ type: "error", message: "Due date cannot be in the past." });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      await pb.collection("todos").create<Todo>({
        title: trimmedTitle,
        description: description.trim(),
        completed: status === "completed",
        status,
        priority,
        due_date: dueDate,
      });

      setTitle("");
      setDescription("");
      setStatus("pending");
      setPriority("medium");
      setDueDate("");
      onCreated?.();
      setFeedback({ type: "success", message: "Task created successfully" });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to create the task. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl shadow-black/10 sm:p-6"
    >
      <div className="mb-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-400">
          New task
        </p>
        <h2 className="text-xl font-semibold text-white">Create a todo</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Add a clear next step to your workspace.
        </p>
      </div>

      <div className="space-y-4">
        <label className="flex flex-col gap-2 text-sm font-medium text-slate-200">
          Title <span className="text-indigo-400">*</span>
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            disabled={isSubmitting}
            placeholder="e.g. Plan tomorrow's priorities"
            className="min-h-11 rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm font-medium text-slate-200">
          Description
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            disabled={isSubmitting}
            placeholder="Add helpful context (optional)"
            rows={4}
            className="resize-y rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-200">
            Status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as TodoStatus)}
              disabled={isSubmitting}
              className="min-h-11 rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 text-sm text-white outline-none transition hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15 disabled:cursor-not-allowed disabled:opacity-60"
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
              value={priority}
              onChange={(event) => setPriority(event.target.value as TodoPriority)}
              disabled={isSubmitting}
              className="min-h-11 rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 text-sm text-white outline-none transition hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15 disabled:cursor-not-allowed disabled:opacity-60"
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
              value={dueDate}
              ref={dueDateInputRef}
              onFocus={(event) => {
                event.currentTarget.min = getTodayDate();
              }}
              onChange={(event) => setDueDate(event.target.value)}
              disabled={isSubmitting}
              className="min-h-11 rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 text-sm text-white outline-none transition hover:border-slate-600 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/15 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </label>
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-400/25 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 disabled:shadow-none"
      >
        {isSubmitting ? "Creating..." : "Create todo"}
      </button>

      {feedback && (
        <p
          role={feedback.type === "error" ? "alert" : "status"}
          className={`mt-4 rounded-lg border px-3 py-2.5 text-sm ${
            feedback.type === "success"
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
              : "border-rose-500/20 bg-rose-500/10 text-rose-300"
          }`}
        >
          {feedback.message}
        </p>
      )}
    </form>
  );
}
