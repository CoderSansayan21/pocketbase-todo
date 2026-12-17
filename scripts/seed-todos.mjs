import PocketBase from "pocketbase";

const pocketbaseUrl =
  process.env.POCKETBASE_URL ?? process.env.NEXT_PUBLIC_POCKETBASE_URL;
const adminEmail = process.env.PB_ADMIN_EMAIL;
const adminPassword = process.env.PB_ADMIN_PASSWORD;

// These exact title/description pairs identify records created by the previous
// seed script. No other records are targeted by the legacy cleanup.
const legacySeedRecords = [
  {
    title: "Plan the week ahead",
    description: "Review priorities and block focused time for the most important work.",
  },
  {
    title: "Reply to outstanding emails",
    description: "Clear the inbox and respond to messages that need a thoughtful answer.",
  },
  {
    title: "Schedule the quarterly planning meeting",
    description: "Find a time that works for the team and send an agenda before the meeting.",
  },
  {
    title: "Update the project documentation",
    description: "Document the latest setup steps and capture the decisions from this sprint.",
  },
  {
    title: "Prepare the client presentation",
    description: "Polish the narrative, confirm the metrics, and rehearse the key talking points.",
  },
  {
    title: "Book a preventative health checkup",
    description: "Call the clinic and choose an appointment time for the annual checkup.",
  },
  {
    title: "Organize the shared drive",
    description: "Archive outdated files and make the current project folders easier to navigate.",
  },
];

// These reserved IDs make the replacement seed set deterministic and idempotent.
const seedTodos = [
  {
    id: "taskflowseed001",
    title: "Review the product roadmap",
    description: "Align the next quarter's milestones with customer feedback and team capacity.",
    completed: false,
    status: "in_progress",
    priority: "high",
    due_date: "2026-12-22",
  },
  {
    id: "taskflowseed002",
    title: "Set up the monthly budget review",
    description: "Gather recent expenses, compare them with the plan, and note any adjustments.",
    completed: false,
    status: "pending",
    priority: "medium",
    due_date: "2026-12-24",
  },
  {
    id: "taskflowseed003",
    title: "Finalize the onboarding checklist",
    description: "Confirm that access, introductions, and first-week resources are ready for new teammates.",
    completed: false,
    status: "in_progress",
    priority: "high",
    due_date: "2026-12-28",
  },
  {
    id: "taskflowseed004",
    title: "Archive completed project notes",
    description: "Move finished project notes into the archive and keep the active workspace focused.",
    completed: true,
    status: "completed",
    priority: "low",
    due_date: "",
  },
  {
    id: "taskflowseed005",
    title: "Prepare the team retrospective",
    description: "Collect discussion topics and invite the team to add wins, risks, and ideas.",
    completed: false,
    status: "pending",
    priority: "medium",
    due_date: "2026-12-30",
  },
  {
    id: "taskflowseed006",
    title: "Refresh the personal portfolio",
    description: "Add the latest work samples and update the introduction with current goals.",
    completed: true,
    status: "completed",
    priority: "low",
    due_date: "",
  },
  {
    id: "taskflowseed007",
    title: "Plan the next customer check-in",
    description: "Review the open action items and prepare a concise agenda for the next conversation.",
    completed: false,
    status: "in_progress",
    priority: "high",
    due_date: "2027-01-05",
  },
];

function isLegacySeedRecord(record) {
  return legacySeedRecords.some(
    (legacyRecord) =>
      legacyRecord.title === record.title &&
      legacyRecord.description === record.description,
  );
}

try {
  if (!pocketbaseUrl) {
    throw new Error(
      "Set NEXT_PUBLIC_POCKETBASE_URL or POCKETBASE_URL before seeding.",
    );
  }

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "Set PB_ADMIN_EMAIL and PB_ADMIN_PASSWORD to seed a protected PocketBase collection.",
    );
  }

  const pb = new PocketBase(pocketbaseUrl);
  await pb.collection("_superusers").authWithPassword(adminEmail, adminPassword);

  const existingTodos = await pb.collection("todos").getFullList({
    fields: "id,title,description",
  });
  const reservedSeedIds = new Set(seedTodos.map((todo) => todo.id));
  const recordsToDelete = existingTodos.filter(
    (record) => reservedSeedIds.has(record.id) || isLegacySeedRecord(record),
  );

  for (const record of recordsToDelete) {
    await pb.collection("todos").delete(record.id);
  }

  for (const todo of seedTodos) {
    await pb.collection("todos").create(todo);
  }

  console.log(
    `Seed replacement complete: ${recordsToDelete.length} old seed record(s) removed, ${seedTodos.length} new record(s) created.`,
  );
} catch (error) {
  console.error(
    "Seed replacement failed:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
}
