"use client";

import { useState } from "react";
import { useEffect } from "react";
import TodoForm from "@/src/components/TodoForm";
import TodoList from "@/src/components/TodoList";

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;

    const timeout = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function refreshTodos() {
    setRefreshKey((key) => key + 1);
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-500 text-lg font-bold text-white shadow-lg shadow-indigo-500/25">
              ✓
            </span>
            <div>
              <p className="text-sm font-semibold tracking-wide text-white">
                Taskflow
              </p>
              <p className="text-xs text-slate-400">Simple, focused planning</p>
            </div>
          </div>
          <span className="hidden rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-400 sm:inline-flex">
            Todo workspace
          </span>
        </header>

        <section className="py-12 sm:py-16">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-indigo-400">
            Your daily workspace
          </p>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Make space for what matters.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-slate-400 sm:text-lg">
            Capture your next step, keep it visible, and move through your day
            with less friction.
          </p>
        </section>

        <div className="grid flex-1 items-start gap-6 pb-8 lg:grid-cols-[minmax(280px,0.75fr)_minmax(0,1.25fr)]">
          <TodoForm
            onCreated={() => {
              refreshTodos();
              setToast("Task created successfully");
            }}
          />
          <TodoList
            refreshKey={refreshKey}
            onUpdated={(message) => {
              refreshTodos();
              setToast(message);
            }}
          />
        </div>

        <footer className="border-t border-slate-800 pt-5 text-xs text-slate-500">
          Built for small steps and steady progress.
        </footer>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-xl border border-emerald-500/25 bg-slate-900 px-4 py-3 text-sm font-medium text-emerald-300 shadow-2xl shadow-black/30 sm:bottom-6 sm:right-6"
        >
          <span className="flex size-5 items-center justify-center rounded-full bg-emerald-500/15 text-xs">
            ✓
          </span>
          {toast}
        </div>
      )}
    </main>
  );
}
