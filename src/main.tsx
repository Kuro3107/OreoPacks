import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion, MotionConfig } from "motion/react";
import {
  Layers,
  BookOpen,
  History,
  Volume2,
  VolumeX,
  UserRound,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Heart,
  ChevronsUpDown,
  Info,
  X,
  ArrowRight,
  PackageOpen,
  Star,
} from "lucide-react";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/be-vietnam-pro/900.css";
import "./style.css";
import url from "../supabase/functions/oreo-open/catalog.json?url";
import {
  rank,
  type Card,
  type Pack,
} from "../supabase/functions/oreo-open/draw.ts";
import { db, load, openPack, star, type Book, type Pull } from "./store";
let sets: Pack[] = [];
const cards = new Map<string, Card>();
const empty: Book = { stars: [], pulls: [] };
const find = (id: string) => sets.find((p) => p.id === id)!;
const modes = ["Pocket", "Traditional"];
const tabs = ["Mở gói", "Album", "Lịch sử"];
const icons = [PackageOpen, BookOpen, History];
let audio: AudioContext | undefined;
function tone(freq: number) {
  try {
    audio ??= new AudioContext();
    void audio.resume();
    const t = audio.currentTime;
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.frequency.value = freq;
    osc.frequency.exponentialRampToValueAtTime(freq * 1.6, t + 0.14);
    gain.gain.value = 0.05;
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(t + 0.36);
  } catch {}
}
function Wrapper({ p }: { p: Pack }) {
  return (
    <div
      className="foil"
      style={
        { "--h": (sets.indexOf(p) * 47 + 14) % 360 } as React.CSSProperties
      }
    >
      <div className="seam" />
      <div className="wrapBody">
        <div className="flex justify-between w-full">
          <span>OP / {p.id}</span>
          <span>✧ ✧ ✧</span>
        </div>
        <div className="stamp">
          <Sparkles size={44} />
        </div>
        <div className="packName">{p.name}</div>
        <div className="edition">
          {p.pocket ? "POCKET" : "TRADITIONAL"} • {p.pocket ? 5 : 10} CARDS
        </div>
      </div>
      <div className="seam" />
    </div>
  );
}
import { useFacts, useNames } from "./live";
const Names = React.createContext<Map<string, string> | null | undefined>(
  undefined,
);
function Details({ id }: { id: string }) {
  const facts = useFacts(id);
  return (
    <>
      <div className="large">
        <Face id={id} live={facts?.card} />
      </div>
      <p className="text-center">
        {facts === undefined
          ? "Đang tra cứu TCGdex…"
          : facts
            ? "TCGdex · " + facts.description
            : "Đang dùng dữ liệu dự phòng"}
      </p>
    </>
  );
}
function Face({ id, live }: { id: string; live?: Card }) {
  const names = React.useContext(Names);
  const c = live ?? cards.get(id) ?? ([id, id, "—"] as Card);
  return (
    <div className={"face r" + rank(c)}>
      <small>{id}</small>
      <div className="flex flex-col items-center gap-3">
        <Star size={28} />
        <b>{live?.[1] ?? names?.get(id) ?? c[1]}</b>
      </div>
      <small>{c[2]}</small>
    </div>
  );
}
function App() {
  const [tab, setTab] = useState(0),
    [id, select] = useState("A1"),
    [modal, setModal] = useState(""),
    [n, batch] = useState(1),
    [sound, mute] = useState(true),
    [book, update] = useState<Book>(empty),
    [busy, lock] = useState(true),
    [error, warn] = useState(""),
    [uid, user] = useState(""),
    [email, mail] = useState(""),
    [query, search] = useState(""),
    [group, series] = useState(""),
    [filter, filterBy] = useState("Tất cả"),
    [pull, result] = useState<Pull | null>(null),
    [at, index] = useState(-1),
    [detail, focus] = useState(""),
    [ready, enable] = useState(false);
  const [tear, setTear] = useState(0);
  const names = useNames(id);
  const p = find(id),
    options = sets.filter((s) => s.pocket === p.pocket),
    position = options.indexOf(p);
  const step = (delta: number) =>
    options[(position + delta + options.length) % options.length];
  const counts = useMemo(() => {
    const tally = new Map<string, number>();
    for (const e of book.pulls)
      for (const c of e.cards) tally.set(c, (tally.get(c) || 0) + 1);
    return tally;
  }, [book.pulls]);
  const have = p.cards.filter((c) => counts.has(c[0])).length;
  const total = book.pulls.reduce((a, x) => a + x.n, 0);
  useEffect(() => {
    let alive = true;
    async function init() {
      try {
        const session = db ? (await db.auth.getSession()).data.session : null;
        const u = session?.user.id || "";
        user(u);
        mail(session?.user.email || "");
        const loaded = await load(u);
        if (alive) {
          update(loaded);
          enable(true);
        }
      } catch (e) {
        warn(e instanceof Error ? e.message : "Không tải được album.");
      } finally {
        lock(false);
      }
    }
    init();
    const listener = db?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") location.reload();
    });
    return () => {
      alive = false;
      listener?.data.subscription.unsubscribe();
    };
  }, []);
  function choose(s: Pack) {
    select(s.id);
    series("");
    search("");
    setModal("");
    filterBy("Tất cả");
  }
  function nav(t: number) {
    setTab(t);
    search("");
    filterBy("Tất cả");
    setModal("");
    result(null);
    focus("");
    window.scrollTo(0, 0);
  }
  function ping(freq = 440) {
    if (sound) tone(freq);
  }
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    lock(true);
    warn("");
    try {
      await fn();
    } catch (e) {
      warn(
        e instanceof Error
          ? e.message
          : "Không thể lưu. Hãy kiểm tra kết nối và bộ nhớ.",
      );
    } finally {
      lock(false);
    }
  }
  function open() {
    if (!ready || busy) return;
    ping(260);
    setTear(1);
    run(async () => {
      const [next] = await Promise.all([
        openPack(uid, p, n, book),
        new Promise((r) => setTimeout(r, 460)),
      ]).finally(() => setTear(0));
      update(next);
      result(next.pulls[0]);
      index(0);
      ping(660);
    });
  }
  function albumEntry(c: string) {
    focus(c);
  }
  function next() {
    if (!pull) return;
    index(at + 1);
    ping(at % 2 ? 510 : 620);
  }
  const list = p.cards.filter(
    ([code, name]) =>
      (code + " " + name).toLowerCase().includes(query.toLowerCase()) &&
      (filter === "Tất cả" ||
        (filter === "Đã có"
          ? counts.has(code)
          : filter === "Còn thiếu"
            ? !counts.has(code)
            : book.stars.includes(code))),
  );
  const panel = (
    title: string,
    child: React.ReactNode,
    close = () => setModal(""),
  ) => (
    <div
      className="overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="sheet">
        <div className="flex justify-between items-center mb-5">
          <h2>{title}</h2>
          <button aria-label="Đóng" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        {child}
      </div>
    </div>
  );
  const picker = (
    <button
      className="picker"
      onClick={() => {
        series("");
        search("");
        setModal("sets");
      }}
    >
      {p.name} <ChevronsUpDown size={18} />
    </button>
  );
  return (
    <>
      <Names.Provider value={names}>
        <header>
          <div className="bar">
            <button className="brand" onClick={() => nav(0)}>
              <span>
                <Layers />
              </span>
              Oreo<i>Packs</i>
            </button>
            <nav>
              {tabs.map((x, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={x}
                    className={tab === i ? "active" : ""}
                    onClick={() => nav(i)}
                  >
                    <Icon size={18} />
                    {x}
                  </button>
                );
              })}
            </nav>
            <div className="flex gap-2">
              <button
                className="icon"
                aria-label="Âm thanh"
                aria-pressed={sound}
                onClick={() => {
                  if (!sound) tone(520);
                  mute(!sound);
                }}
              >
                {sound ? <Volume2 /> : <VolumeX />}
              </button>
              <button
                className="icon"
                aria-label="Tài khoản"
                onClick={() => setModal("user")}
              >
                <UserRound />
              </button>
            </div>
          </div>
        </header>
        {error && (
          <div role="alert">
            {error}
            <button onClick={() => location.reload()}>Tải lại</button>
          </div>
        )}
        <main>
          {tab !== 2 && (
            <div className="mode">
              {modes.map((x, i) => (
                <button
                  key={x}
                  className={Number(!p.pocket) === i ? "active" : ""}
                  onClick={() => {
                    if (i !== Number(!p.pocket))
                      choose(find(i ? "base1" : "A1"));
                  }}
                >
                  {x}
                </button>
              ))}
            </div>
          )}
          {tab === 0 ? (
            <div className="home">
              <div className="stage">
                <div className="halo" />
                <div className="orbit" />
                <div className="orbit second" />
                <motion.div
                  key={p.id}
                  className="pile"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28 }}
                >
                  {[-1, 1].map((d) => (
                    <button
                      key={d}
                      aria-label={step(d).name}
                      className={"side " + (d === 1 ? "right" : "left")}
                      onClick={() => choose(step(d))}
                    >
                      <Wrapper p={step(d)} />
                    </button>
                  ))}
                  <button
                    className="front"
                    aria-label="Xé gói"
                    disabled={!ready || busy}
                    style={{ "--cut": tear } as React.CSSProperties}
                    onPointerDown={(e) => {
                      const el = e.currentTarget;
                      el.dataset.start = String(e.clientX);
                      el.setPointerCapture(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                      const el = e.currentTarget;
                      if (el.hasPointerCapture(e.pointerId))
                        setTear(
                          Math.min(
                            0.97,
                            Math.abs(e.clientX - Number(el.dataset.start)) /
                              el.offsetWidth,
                          ),
                        );
                    }}
                    onPointerCancel={() => setTear(0)}
                    onPointerUp={(e) => {
                      if (tear > 0.42) open();
                      else setTear(0);
                      e.currentTarget.dataset.drag = String(tear > 0.06);
                    }}
                    onClick={(e) => {
                      if (!e.detail || e.currentTarget.dataset.drag !== "true")
                        open();
                    }}
                  >
                    <Wrapper p={p} />
                  </button>
                </motion.div>
                {[-1, 1].map((d) => (
                  <button
                    className={"arrow icon " + (d === 1 ? "forward" : "")}
                    key={d}
                    aria-label={d === 1 ? "Bộ sau" : "Bộ trước"}
                    onClick={() => choose(step(d))}
                  >
                    {d === 1 ? <ChevronRight /> : <ChevronLeft />}
                  </button>
                ))}
              </div>
              <div className="control">
                <small>
                  {p.group} · {p.id}
                </small>
                {picker}
                <div className="flex justify-between text-sm">
                  <span>Đã sưu tầm</span>
                  <b>
                    {have} / {p.cards.length}
                  </b>
                </div>
                <progress max={p.cards.length} value={have} />
                <div className="actions">
                  <div className="amount">
                    {[1, 10].map((v) => (
                      <button
                        key={v}
                        className={v === n ? "active" : ""}
                        onClick={() => batch(v)}
                      >
                        ×{v}
                      </button>
                    ))}
                  </div>
                  <button
                    className="primary"
                    disabled={!ready || busy}
                    onClick={open}
                  >
                    <Sparkles size={19} />{" "}
                    {busy ? "Đang tải…" : "Mở " + n + " gói"}
                  </button>
                </div>
                <button className="hint" onClick={() => setModal("info")}>
                  <Info size={15} />
                  {n * (p.pocket ? 5 : 10)} thẻ · Tỷ lệ mô phỏng
                </button>
              </div>
            </div>
          ) : tab === 1 ? (
            <>
              <div className="albumHead">
                {picker}
                <span>
                  {have} / {p.cards.length} thẻ
                </span>
              </div>
              <div className="filters">
                <input
                  placeholder="Tìm tên hoặc mã thẻ"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <select
                  aria-label="Lọc album"
                  value={filter}
                  onChange={(e) => filterBy(e.target.value)}
                >
                  {["Tất cả", "Đã có", "Còn thiếu", "Yêu thích"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>
              <div className="gridCards">
                {list.map(([c]) => (
                  <button
                    key={c}
                    className={counts.has(c) ? "" : "missing"}
                    onClick={() => albumEntry(c)}
                  >
                    <Face id={c} />
                    <div className="flex justify-between items-center pt-2">
                      <span>
                        {counts.has(c) ? "×" + counts.get(c) : "Chưa có"}
                      </span>
                      {book.stars.includes(c) && (
                        <Heart size={16} fill="hotpink" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
              {!list.length && <p>Không tìm thấy thẻ phù hợp.</p>}
            </>
          ) : (
            <>
              <h2>Lịch sử mở gói</h2>
              <p>
                {total} gói · {counts.size} thẻ khác nhau · {book.stars.length}{" "}
                yêu thích
              </p>
              {!total && (
                <button className="primary" onClick={() => nav(0)}>
                  Mở gói đầu tiên
                </button>
              )}
              {book.pulls.map((e) => (
                <button
                  className="entry"
                  key={e.id}
                  onClick={() => {
                    choose(find(e.pack));
                    result(e);
                    index(e.cards.length);
                  }}
                >
                  <div>
                    <b>
                      {find(e.pack)?.name} ×{e.n}
                    </b>
                    <br />
                    <small>
                      {new Date(e.created_at).toLocaleString("vi-VN")}
                    </small>
                  </div>
                  {e.cards.length} thẻ <ChevronRight />
                </button>
              ))}
            </>
          )}
        </main>
        {modal === "sets" &&
          panel(
            "Chọn bộ thẻ",
            <>
              <div className="filters">
                <input
                  aria-label="Tìm bộ"
                  placeholder="Tên bộ, mã…"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <select
                  aria-label="Series"
                  value={group}
                  onChange={(e) => series(e.target.value)}
                >
                  <option value="">Tất cả series</option>
                  {[...new Set(options.map((s) => s.group))].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>
              {options
                .filter(
                  (x) =>
                    (!group || x.group === group) &&
                    (x.id + " " + x.name)
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                )
                .map((s) => (
                  <button
                    className="entry"
                    key={s.id}
                    onClick={() => choose(s)}
                  >
                    <div>
                      <b>{s.name}</b>
                      <br />
                      <small>
                        {s.group} · {s.id}
                      </small>
                    </div>
                    {s.cards.length} thẻ
                    <ChevronRight />
                  </button>
                ))}
            </>,
          )}
        {modal === "info" &&
          panel(
            "Tỷ lệ mô phỏng",
            <>
              <p>
                Mỗi gói có {p.pocket ? 5 : 10} thẻ. Các vị trí đầu rút từ nhóm
                phổ thông, hai vị trí áp cuối từ nhóm không phổ thông.
              </p>
              <p>
                Lá cuối thuộc nhóm hiếm (77%), đặc biệt (21%) hoặc cao cấp (2%).
                Nếu bộ thiếu một nhóm, game chọn nhóm gần nhất. Có thể rút
                trùng.
              </p>
              <p>
                {names
                  ? "Tên thẻ từ TCGdex. "
                  : names === null
                    ? "Đang dùng danh mục dự phòng. "
                    : "Đang cập nhật tên thẻ. "}
                Các bộ Promo cũng mở được trong mô phỏng này. Tỷ lệ do OreoPacks
                đặt ra. Tên, mã và độ hiếm từ{" "}
                <a href="https://tcgdex.dev/" target="_blank" rel="noreferrer">
                  TCGdex
                </a>
                . Thẻ hiển thị dạng chữ.
              </p>
            </>,
          )}
        {modal === "user" &&
          panel(
            "Tài khoản",
            <>
              <p>{email || "Khách · Album lưu trên trình duyệt này."}</p>
              <p>
                Album khách và album nhóm được lưu riêng. {total} gói đã mở.
              </p>
              {db ? (
                <button
                  className="primary"
                  onClick={() =>
                    run(async () => {
                      const res = uid
                        ? await db!.auth.signOut({ scope: "local" })
                        : await db!.auth.signInWithOAuth({
                            provider: "google",
                            options: { redirectTo: location.origin },
                          });
                      if (res.error) throw res.error;
                    })
                  }
                >
                  {uid ? "Đăng xuất" : "Đăng nhập Google"}
                </button>
              ) : (
                <p>
                  Máy chủ nhóm chưa được cấu hình. Hãy giữ dữ liệu trình duyệt
                  để bảo toàn album.
                </p>
              )}
            </>,
          )}
        {pull && (
          <div className="overlay">
            <section className="sheet reveal">
              <div className="flex justify-between items-center">
                <b>{find(pull.pack).name}</b>
                <button
                  aria-label="Đóng kết quả"
                  className="icon"
                  onClick={() => result(null)}
                >
                  <X />
                </button>
              </div>
              {at < pull.cards.length ? (
                <>
                  <p>
                    Thẻ {at + 1} / {pull.cards.length}
                  </p>
                  <motion.button
                    key={at}
                    className="large"
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    onDragEnd={(_, info) => {
                      if (Math.abs(info.offset.x) > 50) next();
                    }}
                    initial={{ rotateY: 90, opacity: 0 }}
                    animate={{ rotateY: 0, opacity: 1 }}
                    onClick={next}
                  >
                    <Face id={pull.cards[at]} />
                  </motion.button>
                  <button className="primary" onClick={next}>
                    Tiếp theo <ArrowRight size={17} />
                  </button>
                  <button
                    className="hint"
                    onClick={() => index(pull.cards.length)}
                  >
                    Xem tất cả
                  </button>
                </>
              ) : (
                <>
                  <p>{pull.cards.length} thẻ · Đã lưu vào album</p>
                  <div className="gridCards">
                    {pull.cards.map((c, i) => (
                      <button key={i} onClick={() => albumEntry(c)}>
                        <Face id={c} />
                        {book.pulls[0].id === pull.id &&
                        counts.get(c) ===
                          pull.cards.filter((x) => x === c).length &&
                        pull.cards.indexOf(c) === i
                          ? "Mới"
                          : "×" + counts.get(c)}
                      </button>
                    ))}
                  </div>
                  <button className="primary" onClick={() => nav(1)}>
                    Xem album
                  </button>
                </>
              )}
            </section>
          </div>
        )}
        {detail &&
          panel(
            "Chi tiết thẻ",
            <>
              <Details id={detail} />
              <button
                disabled={busy || !ready}
                className="primary"
                onClick={() =>
                  run(async () => update(await star(uid, detail, book)))
                }
              >
                <Heart size={18} />
                {book.stars.includes(detail) ? "Bỏ yêu thích" : "Yêu thích"}
              </button>
            </>,
            () => focus(""),
          )}
      </Names.Provider>
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
fetch(url)
  .then((r) => r.json())
  .then((data) => {
    sets = data;
    sets.forEach((p) => p.cards.forEach((c) => cards.set(c[0], c)));
    root.render(
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>,
    );
  })
  .catch(() =>
    root.render(
      <button onClick={() => location.reload()}>
        Không tải được danh mục. Thử lại
      </button>,
    ),
  );
