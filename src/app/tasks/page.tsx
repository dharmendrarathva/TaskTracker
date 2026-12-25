import Link from "next/link";

const links = [
  { href: "/myplans", title: "My plans", text: "Daily tasks, streaks and progress charts" },
  { href: "/checklist", title: "Task checklists", text: "Topics and subtopics to tick off any time" },
];

export default function TasksPage() {
  return (
    <main className="min-h-screen bg-black px-6 py-16 text-white">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-4xl font-bold tracking-tight">Tasks</h1>
        <p className="mt-2 text-neutral-400">Choose where you want to work.</p>

        <nav className="mt-10 grid gap-4 sm:grid-cols-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex min-h-44 flex-col justify-end rounded-2xl border border-neutral-800 bg-neutral-950 p-6 transition-colors hover:border-emerald-500 hover:bg-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
            >
              <span className="text-xl font-semibold">{link.title}</span>
              <span className="mt-2 text-sm text-neutral-400">{link.text}</span>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}