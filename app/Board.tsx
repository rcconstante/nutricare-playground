'use client';
import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  PanelLeft,
  Minus,
  Plus,
  Scan,
  Hand,
  HeartHandshake,
  ShieldCheck,
  UsersRound,
  X,
  Download,
  Search,
  Maximize2,
  Layers3,
} from 'lucide-react';
import groups from './screens.json';
const roles = ['Account', 'Registered donor', 'SMC staff'];
const icons = [ShieldCheck, HeartHandshake, UsersRound];
const screens = groups.flatMap((g, row) =>
  g.screens.map((s, col) => ({ ...s, row, col, group: g.title, role: g.role })),
);
type Screen = (typeof screens)[number];
const src = (id: string, page = 1) =>
  '/screens/' + id + (page === 1 ? '' : '-' + page) + '.webp';
const H = 750,
  W = 340,
  pad = 48;
const width =
  Math.max(...groups.map((g) => g.screens.length)) * W + pad * 2 - 64;
const height = H * groups.length + 100;
const bounded = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));
function Inspector({
  screen,
  close,
  change,
}: {
  screen: Screen;
  close: () => void;
  change: (s: Screen) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState(1);
  const index = screens.indexOf(screen);
  const step = (dir: number) => {
    const next = screens[index + dir];
    if (next) {
      setPage(1);
      change(next);
    }
  };
  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  const wheelAt = useRef(0);
  const touch = useRef([0, 0]);
  return (
    <dialog
      ref={ref}
      aria-label="Screenshot viewer"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowDown')
          setPage((p) => Math.min(p + 1, screen.pages));
        if (e.key === 'ArrowUp') setPage((p) => Math.max(1, p - 1));
      }}
    >
      <div className="inspectHead">
        <div>
          <small>
            {screen.role} / {screen.group}
          </small>
          <h2>{screen.title}</h2>
        </div>
        <div className="line">
          <a
            className="btn"
            href={src(screen.id, page)}
            download={screen.id + '-' + page + '.webp'}
            title="Download screenshot"
            aria-label="Download screenshot"
          >
            <Download />
          </a>
          <button title="Close" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
      </div>
      <div
        className="view"
        onWheel={(e) => {
          if (Math.abs(e.deltaY) < 8 || Date.now() - wheelAt.current < 320)
            return;
          wheelAt.current = Date.now();
          setPage((p) => bounded(p + (e.deltaY > 0 ? 1 : -1), 1, screen.pages));
        }}
        onTouchStart={(e) =>
          (touch.current = [e.touches[0].clientX, e.touches[0].clientY])
        }
        onTouchEnd={(e) => {
          const x = e.changedTouches[0].clientX - touch.current[0],
            y = e.changedTouches[0].clientY - touch.current[1];
          if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y))
            step(x < 0 ? 1 : -1);
          else if (Math.abs(y) > 55)
            setPage((p) => bounded(p + (y < 0 ? 1 : -1), 1, screen.pages));
        }}
      >
        <button
          aria-label="Previous screen"
          disabled={!index}
          onClick={() => step(-1)}
        >
          <ArrowLeft />
        </button>
        <img
          src={src(screen.id, page)}
          alt={screen.title + ' screenshot ' + page}
        />
        <button
          aria-label="Next screen"
          disabled={index === screens.length - 1}
          onClick={() => step(1)}
        >
          <ArrowRight />
        </button>
      </div>
      <div className="viewFoot">
        <span>
          Screen {index + 1} of {screens.length}
        </span>
        {screen.pages > 1 && (
          <div className="line">
            <button
              disabled={page === 1}
              aria-label="Scroll up"
              onClick={() => setPage(page - 1)}
            >
              <ChevronUp />
            </button>{' '}
            Part {page} / {screen.pages}{' '}
            <button
              disabled={page === screen.pages}
              aria-label="Scroll down"
              onClick={() => setPage(page + 1)}
            >
              <ChevronDown />
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
export default function Board({ home }: { home?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1),
    z = useRef(1);
  const [active, setActive] = useState(0);
  const [sidebar, show] = useState(true);
  const [selected, select] = useState<Screen>();
  const [search, filter] = useState('');
  const [drag, setDrag] = useState(false);
  const points = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ x: 0, y: 0, dx: 0, dy: 0, d: 0, moved: false });
  const zoom = useCallback((value: number, x?: number, y?: number) => {
    const el = ref.current!;
    const next = bounded(value, 0.12, 2);
    const cx = x ?? el.clientWidth / 2,
      cy = y ?? el.clientHeight / 2;
    const k = next / z.current;
    const left = (el.scrollLeft + cx) * k - cx,
      top = (el.scrollTop + cy) * k - cy;
    z.current = next;
    setScale(next);
    el.style.setProperty('--z', String(next));
    el.scrollTo(left, top);
  }, []);
  const jump = useCallback(
    (row: number, col = 0, fit = false) => {
      const el = ref.current!;
      const mobile = window.innerWidth <= 760;
      if (mobile) show(false);
      const w = el.clientWidth;
      const size = fit
        ? Math.min(
            w / (W * groups[row].screens.length + 30),
            el.clientHeight / H,
          )
        : Math.min(
            1.12,
            (el.clientHeight - 64) / H,
            w /
              (mobile
                ? 360
                : Math.min(Math.max(2, Math.round(w / 310)), 4) * W),
          );
      zoom(size);
      el.scrollTo({ left: col * W * z.current, top: row * H * z.current });
      setActive(row);
    },
    [zoom],
  );
  useLayoutEffect(() => {
    const el = ref.current!;
    jump(0);
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const r = el.getBoundingClientRect();
        zoom(
          z.current * Math.exp(-e.deltaY * 0.006),
          e.clientX - r.left,
          e.clientY - r.top,
        );
      }
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [jump, zoom]);
  function resetPointers() {
    const el = ref.current!,
      r = el.getBoundingClientRect(),
      [a, b = a] = Array.from(points.current.values());
    if (!a) return;
    gesture.current = {
      x: (a.x + b.x) / 2 - r.left,
      y: (a.y + b.y) / 2 - r.top,
      dx: el.scrollLeft,
      dy: el.scrollTop,
      d: Math.hypot(a.x - b.x, a.y - b.y),
      moved: points.current.size > 1,
    };
  }
  function release(id: number) {
    if (!points.current.delete(id)) return;
    if (points.current.size) {
      resetPointers();
      gesture.current.moved = true;
    } else setDrag(false);
  }
  const go = (s: Screen) => {
    filter('');
    jump(s.row, s.col);
    select(s);
  };
  return (
    <main>
      <header>
        <button
          title="Toggle flows"
          aria-label="Toggle flows"
          onClick={() => show(!sidebar)}
        >
          <PanelLeft />
        </button>
        <a className="boardBrand" href={home} aria-label="NutriCare home">
          <img src="/mark.svg" width="32" height="32" alt="" />
          <strong>NutriCare</strong>
        </a>
        <span className="crumb">/</span>
        <span className="crumb">Screen flows</span>
        <div className="switch">
          {roles.map((role, i) => (
            <button
              key={role}
              aria-pressed={groups[active].role === role}
              onClick={() => {
                filter('');
                jump(groups.findIndex((g) => g.role === role));
              }}
            >
              {['Account', 'Donor', 'Staff'][i]}
            </button>
          ))}
        </div>
        <span className="total">
          <Layers3 />
          {screens.length} screens
        </span>
      </header>
      <div className="shell">
        {sidebar && (
          <>
            <div className="scrim" onClick={() => show(false)} />
            <aside>
              <label>
                <Search />
                <input
                  placeholder="Find a screen"
                  value={search}
                  onChange={(e) => filter(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') filter('');
                  }}
                />
                {search && (
                  <button aria-label="Clear search" onClick={() => filter('')}>
                    <X />
                  </button>
                )}
              </label>
              <nav>
                {search.trim() ? (
                  <Results query={search} go={go} />
                ) : (
                  roles.map((role, i) => {
                    const Icon = icons[i];
                    return (
                      <section key={role}>
                        <h3>
                          <Icon />
                          {role}
                        </h3>
                        {groups.map(
                          (g, row) =>
                            g.role === role && (
                              <button
                                key={g.title}
                                aria-current={active === row}
                                onClick={() => jump(row)}
                              >
                                {g.title}
                                <span>{g.screens.length}</span>
                              </button>
                            ),
                        )}
                      </section>
                    );
                  })
                )}
              </nav>
              <footer>
                <Hand /> Drag to pan · Ctrl + scroll to zoom
              </footer>
            </aside>
          </>
        )}
        <div
          ref={ref}
          tabIndex={0}
          role="region"
          aria-label="Screen canvas"
          className={'canvas' + (drag ? ' dragging' : '')}
          onScroll={(e) =>
            setActive(
              bounded(
                Math.floor(
                  (e.currentTarget.scrollTop +
                    Math.min(
                      e.currentTarget.clientHeight * 0.32,
                      350 * z.current,
                    )) /
                    (H * z.current),
                ),
                0,
                groups.length - 1,
              ),
            )
          }
          onPointerDown={(e) => {
            if (e.button > 1) return;
            points.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            resetPointers();
          }}
          onPointerMove={(e) => {
            if (!points.current.has(e.pointerId)) return;
            const el = e.currentTarget,
              g = gesture.current,
              r = el.getBoundingClientRect();
            points.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            const [a, b = a] = Array.from(points.current.values()),
              x = (a.x + b.x) / 2 - r.left,
              y = (a.y + b.y) / 2 - r.top;
            if (!g.moved && Math.hypot(x - g.x, y - g.y) < 4) return;
            g.moved = true;
            setDrag(true);
            if (!el.hasPointerCapture(e.pointerId))
              el.setPointerCapture(e.pointerId);
            if (g.d) {
              const d = Math.hypot(a.x - b.x, a.y - b.y);
              zoom((z.current * d) / g.d, x, y);
              resetPointers();
            } else el.scrollTo(g.dx + g.x - x, g.dy + g.y - y);
          }}
          onPointerUp={(e) => release(e.pointerId)}
          onPointerCancel={(e) => release(e.pointerId)}
          onPointerLeave={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId))
              release(e.pointerId);
          }}
          onKeyDown={(e) => {
            if (e.key === '+' || e.key === '=') zoom(scale * 1.2);
            if (e.key === '-') zoom(scale / 1.2);
            if (e.key === '0') jump(active, 0, true);
          }}
        >
          <div
            className="space"
            style={{
              width: 'calc(' + width + 'px * var(--z) + 25vw)',
              height: 'calc(' + height + 'px * var(--z) + 55vh)',
            }}
          >
            <div className="board" style={{ width }}>
              {groups.map((g, row) => (
                <article key={g.title} style={{ height: H }}>
                  <div className="sectiontitle">
                    <span>{String(row + 1).padStart(2, '0')}</span>
                    <h2>{g.title}</h2>
                    <small>{g.role}</small>
                  </div>
                  <div className="strip">
                    {screens
                      .filter((s) => s.row === row)
                      .map((s, i) => (
                        <div className="tile" key={s.id}>
                          <button
                            title={'Open ' + s.title}
                            aria-label={'Inspect ' + s.title}
                            onClick={(e) => {
                              if (e.detail === 0 || !gesture.current.moved)
                                select(s);
                            }}
                          >
                            <div className="caption">
                              <span>{s.title}</span>
                              {s.pages > 1 && (
                                <small>
                                  <Layers3 />
                                  {s.pages}
                                </small>
                              )}
                              <Maximize2 />
                            </div>
                            <img
                              alt={s.title}
                              src={src(s.id)}
                              draggable={false}
                              loading={row < 2 ? 'eager' : 'lazy'}
                            />
                          </button>
                          {i < g.screens.length - 1 && <div className="link" />}
                        </div>
                      ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
        <div className="dock">
          <button
            title="Fit flow (0)"
            aria-label="Fit flow"
            onClick={() => jump(active, 0, true)}
          >
            <Scan />
          </button>
          <i />
          <button
            aria-label="Zoom out"
            disabled={scale <= 0.12}
            onClick={() => zoom(scale / 1.2)}
          >
            <Minus />
          </button>
          <button
            className="percent"
            title="Reset zoom"
            onClick={() => zoom(1)}
          >
            {Math.round(scale * 100)}%
          </button>
          <button
            aria-label="Zoom in"
            disabled={scale >= 2}
            onClick={() => zoom(scale * 1.2)}
          >
            <Plus />
          </button>
        </div>
      </div>
      {selected && (
        <Inspector
          screen={selected}
          close={() => select(undefined)}
          change={go}
        />
      )}
    </main>
  );
}
function Results({ query, go }: { query: string; go: (s: Screen) => void }) {
  const found = screens.filter((s) =>
    [s.title, s.role, s.group]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <section>
      <h3>{found.length} results</h3>
      {found.map((s) => (
        <button className="result" key={s.id} onClick={() => go(s)}>
          {s.title}
          <small>{s.role}</small>
        </button>
      ))}
    </section>
  );
}
