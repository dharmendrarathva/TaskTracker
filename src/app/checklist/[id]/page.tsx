"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import ConfirmDialog from "@/components/ConfirmDialog";
import Balloons from "@/components/Balloons";
import styles from "@/components/Check.module.css";

type Item = { _id: string; title: string; completed: boolean };
type Topic = Item & { subtopics: Item[] };
type Checklist = { title: string; topics: Topic[] };

const newItem = (title: string): Item => ({
  _id: Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) =>
    b.toString(16).padStart(2, "0")
  ).join(""),
  title,
  completed: false,
});

const field =
  "w-full rounded-lg border border-neutral-800 bg-black px-3 py-2 text-sm outline-none focus:border-emerald-500";
const primary = "rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium hover:bg-neutral-800";

// From Uiverse.io by byllzz - https://uiverse.io/byllzz/grumpy-gecko-9
// MIT License, Copyright (c) byllzz (Bilal Malik)
function Check({ item, onChange }: { item: Item; onChange: () => void }) {
  return (
    <span className={styles.container}>
      <input
        type="checkbox"
        checked={item.completed}
        onChange={onChange}
        aria-label={item.title}
      />
      <span className={styles.checkmark} />
    </span>
  );
}

export default function ChecklistPage() {
  const { id } = useParams<{ id: string }>();
  const [list, setList] = useState<Checklist | null>(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState("");
  const [topicName, setTopicName] = useState("");
  const [subNames, setSubNames] = useState("");
  const [subInput, setSubInput] = useState("");
  const [topicToDelete, setTopicToDelete] = useState<Topic | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const latest = useRef<Checklist | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    fetch(`/api/checklist/${id}`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) return setError(json.error);
        latest.current = json.data;
        setList(json.data);
      })
      .catch(() => setError("Could not load. Refresh the page."));
  }, [id]);

  // hide balloons after 6 seconds
  useEffect(() => {
    if (!celebrate) return;
    const timer = setTimeout(() => setCelebrate(false), 6000);
    return () => clearTimeout(timer);
  }, [celebrate]);

  // Updates the screen at once, then saves changes in order
  function change(edit: (draft: Checklist) => void) {
    const next = structuredClone(latest.current!);
    edit(next);

    // true only when a topic goes from not done to done
    const topicDone = next.topics.some(
      (t) => t.completed && latest.current!.topics.some((old) => old._id === t._id && !old.completed)
    );
    if (topicDone) setCelebrate(true);

    latest.current = next;
    setList(next);

    queue.current = queue.current.then(async () => {
      try {
        const res = await fetch(`/api/checklist/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topics: next.topics }),
        });
        setError(res.ok ? "" : "Not saved. Refresh the page and try again.");
      } catch {
        setError("Not saved. Check your connection.");
      }
    });
  }

  function addTopic(e: React.FormEvent) {
    e.preventDefault();
    if (!topicName.trim()) return;
    const subtopics = subNames.split("\n").map((s) => s.trim()).filter(Boolean).map(newItem);
    const topic = { ...newItem(topicName.trim()), subtopics };
    change((d) => { d.topics.push(topic); });
    setOpenId(topic._id);
    modal.current?.close();
  }

  function addSubtopic(e: React.FormEvent, i: number) {
    e.preventDefault();
    if (!subInput.trim()) return;
    change((d) => { d.topics[i].subtopics.push(newItem(subInput.trim())); });
    setSubInput("");
  }

  function confirmDeleteTopic() {
    if (!topicToDelete) return;
    const topicId = topicToDelete._id;
    change((d) => { d.topics = d.topics.filter((t) => t._id !== topicId); });
    setTopicToDelete(null);
  }

  if (!list) {
    return <div className="min-h-screen bg-black p-6 text-neutral-300">{error || "Loading..."}</div>;
  }

  const items = list.topics.flatMap((t) => [t, ...t.subtopics]);
  const done = items.filter((x) => x.completed).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;

  return (
    <div className="min-h-screen bg-black px-4 py-8 text-neutral-100">
      {celebrate && <Balloons />}

      <div className="mx-auto max-w-6xl">
        <Link href="/checklist" className="text-sm text-neutral-400 hover:text-white">
          Back to Task
        </Link>

        <div className="mt-4 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{list.title}</h1>
            <p className="mt-1 text-sm text-neutral-400">{done} of {items.length} done</p>
          </div>
          <button
            onClick={() => {
              setTopicName("");
              setSubNames("");
              modal.current?.showModal();
            }}
            className={primary}
          >
            + Add topic
          </button>
        </div>

        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-neutral-800">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${percent}%` }} />
        </div>

        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

        <div className="mt-6 overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950 divide-y divide-neutral-800">
          {list.topics.length === 0 && (
            <p className="p-6 text-center text-sm text-neutral-400">No topics yet. Add your first one.</p>
          )}

          {list.topics.map((topic, i) => {
            const open = openId === topic._id;
            const subDone = topic.subtopics.filter((s) => s.completed).length;

            return (
              <div key={topic._id}>
                <div className="flex items-center gap-3 px-4 hover:bg-neutral-900">
                  <Check
                    item={topic}
                    onChange={() =>
                      change((d) => {
                        const checked = !topic.completed;
                        d.topics[i].completed = checked;
                        d.topics[i].subtopics.forEach((s) => (s.completed = checked));
                      })
                    }
                  />
                  <button
                    onClick={() => {
                      setOpenId(open ? "" : topic._id);
                      setSubInput("");
                    }}
                    aria-expanded={open}
                    className="flex min-w-0 flex-1 items-center justify-between gap-3 py-4 text-left"
                  >
                    <span className={`truncate font-medium text-lg ${topic.completed ? "text-neutral-500 line-through" : ""}`}>
                      {topic.title}
                    </span>
                    <span className="flex shrink-0 items-center gap-3 text-sm text-neutral-500">
                      {subDone}/{topic.subtopics.length}
                      <span className={`transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
                    </span>
                  </button>
                </div>

                {open && (
                  <div className="border-t border-neutral-800 bg-black py-3 pl-11 pr-4">
                    {topic.subtopics.map((sub, j) => (
                      <div key={sub._id} className="flex items-center font-semibold gap-3 py-2 text-lg">
                        <Check
                          item={sub}
                          onChange={() =>
                            change((d) => {
                              d.topics[i].subtopics[j].completed = !sub.completed;
                              d.topics[i].completed = d.topics[i].subtopics.every((s) => s.completed);
                            })
                          }
                        />
                        <span className={`flex-1 ${sub.completed ? "text-neutral-500 line-through" : ""}`}>
                          {sub.title}
                        </span>
                        <button
                          onClick={() => change((d) => { d.topics[i].subtopics.splice(j, 1); })}
                          aria-label={`Delete ${sub.title}`}
                          className="px-2 text-neutral-600 hover:text-red-400"
                        >
                          ✕
                        </button>
                      </div>
                    ))}

                    <form onSubmit={(e) => addSubtopic(e, i)} className="mt-12 flex gap-2">
                      <input
                        value={subInput}
                        onChange={(e) => setSubInput(e.target.value)}
                        placeholder="New subtopic"
                        className={field}
                      />
                      <button className={primary}>Add</button>
                    </form>

                    <button
                      onClick={() => setTopicToDelete(topic)}
                      className="mt-3 text-xs text-neutral-500 hover:text-red-400"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <dialog
        ref={modal}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-neutral-800 bg-neutral-950 p-6 text-neutral-100 backdrop:bg-black/70"
      >
        <form onSubmit={addTopic} className="space-y-4">
          <h2 className="text-lg font-semibold">Add topic</h2>
          <label className="block space-y-1 text-sm text-neutral-400">
            Topic name
            <input
              autoFocus
              required
              value={topicName}
              onChange={(e) => setTopicName(e.target.value)}
              className={`${field} text-neutral-100`}
            />
          </label>
          <label className="block space-y-1 text-sm text-neutral-400">
            Subtopics (optional, one per line)
            <textarea
              rows={4}
              value={subNames}
              onChange={(e) => setSubNames(e.target.value)}
              className={`${field} text-neutral-100`}
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => modal.current?.close()}
              className="rounded-lg px-4 py-2 text-sm text-neutral-400 hover:text-white"
            >
              Cancel
            </button>
            <button className={primary}>Add topic</button>
          </div>
        </form>
      </dialog>

      <ConfirmDialog
        isOpen={topicToDelete !== null}
        title="Delete Topic"
        message={`"${topicToDelete?.title ?? ""}" and its subtopics will be permanently deleted. This action cannot be undone.`}
        confirmText="Yes, Delete"
        cancelText="Cancel"
        onCancel={() => setTopicToDelete(null)}
        onConfirm={confirmDeleteTopic}
      />
    </div>
  );
}