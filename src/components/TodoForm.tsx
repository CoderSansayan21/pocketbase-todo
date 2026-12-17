"use client";

import { FormEvent, useState } from "react";
import pb from "@/src/lib/pocketbase";
import type { Todo } from "@/src/types/todo";

type TodoFormProps = {
  onCreated?: () => void;
};

export default function TodoForm({ onCreated }: TodoFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFeedback({ type: "error", message: "A title is required." });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      await pb.collection("todos").create<Todo>({
        title: trimmedTitle,
        description: description.trim(),
        completed: false,
      });

      setTitle("");
      setDescription("");
      onCreated?.();
      setFeedback({ type: "success", message: "Todo created successfully." });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to create the todo. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-black/[.08] p-6 dark:border-white/[.145]"
    >
      <div>
        <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
          Create a todo
        </h2>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Add a task to your list.
        </p>
      </div>

      <label className="flex flex-col gap-2 text-sm font-medium text-black dark:text-zinc-50">
        Title
        <input
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          disabled={isSubmitting}
          placeholder="Enter a todo title"
          className="rounded-lg border border-black/[.12] bg-transparent px-3 py-2 font-normal outline-none focus:border-black dark:border-white/[.2] dark:focus:border-white"
        />
      </label>

      <label className="flex flex-col gap-2 text-sm font-medium text-black dark:text-zinc-50">
        Description
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          disabled={isSubmitting}
          placeholder="Optional description"
          rows={4}
          className="resize-y rounded-lg border border-black/[.12] bg-transparent px-3 py-2 font-normal outline-none focus:border-black dark:border-white/[.2] dark:focus:border-white"
        />
      </label>

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-lg bg-foreground px-4 py-2 font-medium text-background transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? "Creating..." : "Create todo"}
      </button>

      {feedback && (
        <p
          role="status"
          className={
            feedback.type === "success"
              ? "text-sm text-green-600"
              : "text-sm text-red-600"
          }
        >
          {feedback.message}
        </p>
      )}
    </form>
  );
}
