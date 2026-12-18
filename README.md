# Taskflow – Todo Management App

Taskflow is a simple and responsive Todo Management application built with **Next.js** and **PocketBase**. It helps users organize daily tasks, track progress, manage priorities, and stay on top of deadlines.

## Features

- **Create Tasks** – Add tasks with a title, description, status, priority, and due date.
- **View Tasks** – Display all tasks with their details.
- **Update Tasks** – Edit task information and change task status.
- **Complete Tasks** – Mark tasks as completed.
- **Delete Tasks** – Remove tasks with confirmation.
- **Task Status** – Organize tasks into Pending, In Progress, and Completed.
- **Priority Management** – Set Low, Medium, or High priority.
- **Due Dates** – Assign deadlines and prevent selecting past dates.
- **Search Tasks** – Search tasks by title or description.
- **Filter Tasks** – Filter by All, Pending, and Completed.
- **Notifications** – Receive success and error notifications.
- **Responsive UI** – Designed for desktop, tablet, and mobile devices.

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js | Frontend framework |
| React | UI development |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| PocketBase | Backend and database |
| PocketBase JavaScript SDK | Backend communication |
| Yarn | Package management |

## Getting Started

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd pocketbase-todo
```

### 2. Install Dependencies

```bash
yarn install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_POCKETBASE_URL=YOUR_POCKETBASE_URL
```

### 4. Start PocketBase

Download PocketBase from its official website:

https://pocketbase.io/docs/

Run the PocketBase server:

```bash
./pocketbase serve
```

Open the PocketBase dashboard:

URL=YOUR_POCKETBASE_URL

### 5. Configure the Database

Create a collection named `todos` with these fields:

| Field | Type |
|---|---|
| title | Text |
| description | Text |
| completed | Bool |
| status | Select (Single Select) |
| priority | Select (Single Select) |
| due_date | Date |

**Status options:**
- `pending`
- `in_progress`
- `completed`

**Priority options:**
- `low`
- `medium`
- `high`

Configure the collection API rules according to your development requirements. For production, use appropriate authentication and access rules.

### 6. Run the Development Server

```bash
yarn dev
```

Open http://localhost:3000 in your browser.

## Seed Sample Data

To insert sample tasks into the PocketBase database:

```bash
yarn seed
```

If the seed script requires administrator credentials, configure these environment variables in your terminal before running it:

```powershell
$env:PB_ADMIN_EMAIL="your-admin-email"
$env:PB_ADMIN_PASSWORD="your-admin-password"
yarn seed
```

Never commit administrator credentials to GitHub.

## Project Structure

```text
pocketbase-todo/
├── public/
├── scripts/
│   └── seed-todos.mjs
├── src/
│   ├── app/
│   ├── components/
│   ├── lib/
│   │   └── pocketbase.ts
│   └── types/
│       └── todo.ts
├── .env.example
├── .env.local
├── package.json
└── README.md
```

## Available Commands

| Command | Description |
|---|---|
| `yarn dev` | Start development server |
| `yarn build` | Build production application |
| `yarn start` | Start production server |
| `yarn lint` | Run lint checks |
| `yarn seed` | Insert sample todo data |

## Future Improvements

- User authentication
- Individual user task management
- Dashboard with task statistics
- Advanced filtering and sorting
- Calendar-based task management

## License

This project is developed for learning and personal use.