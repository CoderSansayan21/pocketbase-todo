import PocketBase from "pocketbase";

const pocketbaseUrl =
  process.env.POCKETBASE_URL ?? process.env.NEXT_PUBLIC_POCKETBASE_URL;
const adminEmail = process.env.PB_ADMIN_EMAIL;
const adminPassword = process.env.PB_ADMIN_PASSWORD;

const seedTodos = [
  {
    title: "Plan the week ahead",
    description: "Review priorities and block focused time for the most important work.",
    completed: true,
    status: "completed",
    priority: "high",
    due_date: "",
  },
  {
    title: "Reply to outstanding emails",
    description: "Clear the inbox and respond to messages that need a thoughtful answer.",
    completed: false,
    status: "pending",
    priority: "medium",
    due_date: "",
  },
  {
    title: "Schedule the quarterly planning meeting",
    description: "Find a time that works for the team and send an agenda before the meeting.",
    completed: false,
    status: "in_progress",
    priority: "high",
    due_date: "",
  },
  {
    title: "Update the project documentation",
    description: "Document the latest setup steps and capture the decisions from this sprint.",
    completed: true,
    status: "completed",
    priority: "low",
    due_date: "",
  },
  {
    title: "Prepare the client presentation",
    description: "Polish the narrative, confirm the metrics, and rehearse the key talking points.",
    completed: false,
    status: "in_progress",
    priority: "high",
    due_date: "",
  },
  {
    title: "Book a preventative health checkup",
    description: "Call the clinic and choose an appointment time for the annual checkup.",
    completed: false,
    status: "pending",
    priority: "low",
    due_date: "",
  },
  {
    title: "Organize the shared drive",
    description: "Archive outdated files and make the current project folders easier to navigate.",
    completed: true,
    status: "completed",
    priority: "medium",
    due_date: "",
  },
];

try {
  if (!pocketbaseUrl) {
    throw new Error(
      "Set NEXT_PUBLIC_POCKETBASE_URL or POCKETBASE_URL before seeding.",
    );
  }

  const pb = new PocketBase(pocketbaseUrl);

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "Set PB_ADMIN_EMAIL and PB_ADMIN_PASSWORD to seed a protected PocketBase collection.",
    );
  }

  await pb.collection("_superusers").authWithPassword(adminEmail, adminPassword);

  const existingTodos = await pb.collection("todos").getFullList({
    fields: "title",
  });
  const existingTitles = new Set(existingTodos.map((todo) => todo.title));
  let createdCount = 0;
  let skippedCount = 0;

  for (const todo of seedTodos) {
    if (existingTitles.has(todo.title)) {
      skippedCount += 1;
      continue;
    }

    await pb.collection("todos").create(todo);
    existingTitles.add(todo.title);
    createdCount += 1;
  }

  console.log(
    `Seed complete: ${createdCount} created, ${skippedCount} already existed.`,
  );
} catch (error) {
  console.error(
    "Seed failed:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
}
