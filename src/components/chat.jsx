import { useEffect, useMemo, useRef, useState } from "react";

const usersSeed = [
  { id: "u1", name: "Ali", online: true },
  { id: "u2", name: "Laylo", online: true },
  { id: "u3", name: "samandar", online: false },
];

const groupsSeed = [
  {
    id: "g1",
    name: "Frontend",
    members: ["u1", "u2"],
    messages: [
      { id: "m1", senderId: "u2", text: "Salom!", ts: Date.now() - 60_000 },
    ],
  },
];

const initials = (s) =>
  s
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export default function ChatTailwind() {
  const currentUserId = "u1";
  const [users, setUsers] = useState(usersSeed);
  const [groups, setGroups] = useState(groupsSeed);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState({ type: "group", id: "g1" }); // 'group' | 'dm'
  const [text, setText] = useState("");

  // Create group modal state
  const [showCreate, setShowCreate] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([currentUserId]);

  const [modal, setModal] = useState(null); // { kind: 'audio'|'video'|'screen', title }
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const filteredUsers = useMemo(
    () =>
      users.filter((u) => u.name.toLowerCase().includes(search.toLowerCase())),
    [users, search]
  );
  const filteredGroups = useMemo(
    () =>
      groups.filter((g) => g.name.toLowerCase().includes(search.toLowerCase())),
    [groups, search]
  );

  const entity =
    active.type === "group"
      ? groups.find((g) => g.id === active.id)
      : users.find((u) => u.id === active.id);
  const title = entity?.name || "Chat";

  // Simple DM store (in-memory only)
  const dmRef = useRef({});
  const messages =
    active.type === "group"
      ? entity?.messages || []
      : dmRef.current[active.id] || [];

  const send = () => {
    const t = text.trim();
    if (!t) return;
    const msg = {
      id: Math.random().toString(36).slice(2),
      senderId: currentUserId,
      text: t,
      ts: Date.now(),
    };
    if (active.type === "group") {
      setGroups((gs) =>
        gs.map((g) =>
          g.id === active.id ? { ...g, messages: [...g.messages, msg] } : g
        )
      );
    } else {
      dmRef.current[active.id] = [...(dmRef.current[active.id] || []), msg];
      setUsers((u) => [...u]); // force rerender
    }
    setText("");
  };

  const openModal = async (kind) => {
    try {
      if (kind === "video") {
        streamRef.current = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
      } else if (kind === "screen") {
        streamRef.current = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false,
        });
      } else {
        streamRef.current = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
      }
      setModal({
        kind,
        title:
          kind === "video"
            ? "Video qo'ng'iroq"
            : kind === "screen"
            ? "Ekran ulashish"
            : "Qo'ng'iroq",
      });
    } catch (e) {
      alert("Media permission rad etildi yoki xatolik yuz berdi");
    }
  };

  useEffect(() => {
    if (!modal || !videoRef.current || !streamRef.current) return;
    if (modal.kind === "video" || modal.kind === "screen") {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.onloadedmetadata = () => videoRef.current.play();
    }
  }, [modal]);

  const closeModal = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setModal(null);
  };

  // Create group using modal (not prompt)
  const handleCreateGroup = () => {
    const name = newGroupName.trim();
    if (!name) return alert("Guruh nomini kiriting");
    const members = Array.from(new Set(selectedMembers));
    if (members.length < 2) return alert("Kamida 2 a'zo kerak");
    const g = {
      id: Math.random().toString(36).slice(2),
      name,
      members,
      messages: [
        {
          id: "w",
          senderId: members[0],
          text: `"${name}" guruhiga xush kelibsiz!`,
          ts: Date.now(),
        },
      ],
    };
    setGroups((prev) => [g, ...prev]);
    setShowCreate(false);
    setNewGroupName("");
    setSelectedMembers([currentUserId]);
    setActive({ type: "group", id: g.id });
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200">
      {/* LEFT */}
      <aside className="w-80 border-r border-slate-800 flex flex-col">
        <div className="flex gap-2 p-2 border-b border-slate-800">
          <input
            className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 outline-none"
            placeholder="Qidirish"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 hover:bg-slate-800"
            onClick={() => setShowCreate(true)}
          >
            +G
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <div className="text-xs opacity-60 my-1">GURUHLAR</div>
          {filteredGroups.map((g) => (
            <div
              key={g.id}
              onClick={() => setActive({ type: "group", id: g.id })}
              className={`mb-1 cursor-pointer rounded-lg p-2 ${
                active.type === "group" && active.id === g.id
                  ? "bg-slate-900 border border-slate-800"
                  : "hover:bg-slate-900/50"
              }`}
            >
              <div className="font-semibold">{g.name}</div>
              <div className="text-xs opacity-70">{g.members.length} a'zo</div>
            </div>
          ))}

          <div className="text-xs opacity-60 mt-2 mb-1">FOYDALANUVCHILAR</div>
          {filteredUsers.map((u) => (
            <div
              key={u.id}
              onClick={() => setActive({ type: "dm", id: u.id })}
              className={`mb-1 cursor-pointer rounded-lg p-2 ${
                active.type === "dm" && active.id === u.id
                  ? "bg-slate-900 border border-slate-800"
                  : "hover:bg-slate-900/50"
              }`}
            >
              <div className="font-semibold inline-flex items-center gap-2">
                {u.name}
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    u.online ? "bg-emerald-500" : "bg-slate-500"
                  }`}
                />
              </div>
              <div className="text-xs opacity-70">
                {u.online ? "online" : "offline"}
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* RIGHT */}
      <main className="flex flex-1 flex-col">
        {/* Header */}
        <div className="h-16 border-b border-slate-800 px-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-slate-800 font-bold">
              {initials(title)}
            </div>
            <div>
              <div className="font-bold leading-tight">{title}</div>
              <div className="text-xs opacity-70">
                {active.type === "group"
                  ? `${entity?.members?.length || 0} a'zo`
                  : entity?.online
                  ? "online"
                  : "offline"}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 hover:bg-slate-800"
              title="Qo'ng'iroq"
              onClick={() => openModal("audio")}
            >
              🔊
            </button>
            <button
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 hover:bg-slate-800"
              title="Video"
              onClick={() => openModal("video")}
            >
              📹
            </button>
            <button
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 hover:bg-slate-800"
              title="Ekran ulashish"
              onClick={() => openModal("screen")}
            >
              📺
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`max-w-[65%] rounded-2xl border p-2 ${
                m.senderId === currentUserId
                  ? "self-end bg-teal-800/70 border-teal-900 ml-auto"
                  : "bg-slate-900 border-slate-800"
              }`}
            >
              <div>{m.text}</div>
              <div className="mt-1 text-right text-[10px] opacity-70">
                {new Date(m.ts || Date.now()).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Input bar */}
        <div className="flex gap-2 border-t border-slate-800 p-2">
          <input
            className="flex-1 rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2 outline-none"
            placeholder="Xabar yozish..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
          />
          <button
            className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-2 hover:bg-slate-800"
            onClick={send}
          >
            Yuborish
          </button>
        </div>
      </main>

      {/* CALL / VIDEO / SCREEN MODAL */}
      {modal && (
        <div className="fixed inset-0 grid place-items-center bg-slate-950/60 p-3">
          <div className="w-[520px] max-w-[95vw] rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-xl">
            <div className="mb-2 font-bold">{modal.title}</div>
            {modal.kind === "audio" && (
              <div className="opacity-85">Mikrofon yoqildi. (Demo)</div>
            )}
            {(modal.kind === "video" || modal.kind === "screen") && (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full rounded-lg bg-slate-800"
              />
            )}
            <div className="mt-3 flex justify-end gap-2">
              <button
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 hover:bg-slate-800"
                onClick={closeModal}
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE GROUP MODAL */}
      {showCreate && (
        <div className="fixed inset-0 grid place-items-center bg-slate-950/60 p-3">
          <div className="w-[520px] max-w-[95vw] rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-xl">
            <div className="mb-2 font-bold">Yangi guruh yaratish</div>
            <input
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 outline-none mb-3"
              placeholder="Guruh nomi"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
            />
            <div className="max-h-52 overflow-y-auto border border-slate-800 rounded-md p-2 mb-3">
              {users.map((u) => (
                <label key={u.id} className="flex items-center gap-2 p-1">
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(u.id)}
                    onChange={(e) => {
                      setSelectedMembers((prev) =>
                        e.target.checked
                          ? [...prev, u.id]
                          : prev.filter((id) => id !== u.id)
                      );
                    }}
                  />
                  <div className="ml-1 font-medium">{u.name}</div>
                  <div
                    className={`ml-auto h-2 w-2 rounded-full ${
                      u.online ? "bg-emerald-500" : "bg-slate-500"
                    }`}
                  />
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 hover:bg-slate-800"
                onClick={() => setShowCreate(false)}
              >
                Bekor qilish
              </button>
              <button
                className="rounded-xl border border-slate-700 bg-emerald-600 px-3 py-2 hover:bg-emerald-500 text-black"
                onClick={handleCreateGroup}
              >
                Yaratish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
