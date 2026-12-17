"use client";

import { useEffect, useState } from "react";
import pb from "@/src/lib/pocketbase";
import type { Todo } from "@/src/types/todo";

type TodoListProps = {
  refreshKey?: number;
};

export default function TodoList({ refreshKey = 0 }: TodoListProps) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <section className="flex w-full max-w-md flex-col gap-4" aria-live="polite">
      <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
        Todos
      </h2>

      {isLoading && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Loading todos...
        </p>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {!isLoading && !error && todos.length === 0 && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No todos yet.
        </p>
      )}

      {!isLoading && !error && todos.length > 0 && (
        <ul className="flex flex-col gap-3">
          {todos.map((todo) => (
            <li
              key={todo.id}
              className="rounded-2xl border border-black/[.08] p-4 dark:border-white/[.145]"
            >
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
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
