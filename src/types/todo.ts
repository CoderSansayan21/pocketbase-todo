export type TodoStatus = "pending" | "in_progress" | "completed";
export type TodoPriority = "low" | "medium" | "high";

export interface Todo {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  status: TodoStatus;
  priority: TodoPriority;
  due_date: string;
  created: string;
  updated: string;
}
