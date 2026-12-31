import { useLayoutEffect, useState, useRef, useCallback } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Scan,
  Maximize2,
  Move,
} from 'lucide-react';
import {
  Board,
  Frame,
  boards,
  connector,
  H,
  W,
  number,
  shot,
  byId,
} from './model';
type Point = { x: number; y: number };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export default function Canvas({
  board,
  target,
  wires,
  open,
  change,
}: {
  board: Board;
  target?: Frame;
  wires: boolean;
  open: (n: Frame) => void;
  change: (i: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState('');
  const [camera, set] = useState({ x: 0, y: 0, z: 1 });
  const live = useRef(camera),
    pointers = useRef(new Map<number, Point>()),
    moved = useRef(false);
  const [drag, setDrag] = useState(false);
  const move = useCallback(
    (x: number, y: number, z: number) => {
      const el = ref.current!;
      const w = el.clientWidth,
        h = el.clientHeight;
      const next = {
        x: clamp(
          x,
          Math.min(0, w - board.width * z) - w * 0.36,
          Math.max(0, w - board.width * z) + w * 0.36,
        ),
        y: clamp(
          y,
          Math.min(0, h - board.height * z) - h * 0.24,
          Math.max(0, h - board.height * z) + h * 0.24,
        ),
        z,
      };
      live.current = next;
      set(next);
    },
    [board],
  );
  const fit = useCallback(
    (whole = false) => {
      const el = ref.current!,
        w = el.clientWidth,
        h = el.clientHeight;
      const space = Math.max(60, h - 78);
      const z = whole
        ? Math.min((w - 18) / board.width, space / board.height, 1)
        : Math.min(
            (w - 18) / (w < 650 ? Math.min(board.width, 940) : board.width),
            space / (w < 650 ? 1180 : 1240),
            0.82,
          );
      move(
        Math.max((w - board.width * z) / 2, 0),
        Math.max(8, (h - 64 - board.height * z) / 2),
        z,
      );
    },
    [board, move],
  );
  const zoom = useCallback(
    (factor: number, x?: number, y?: number) => {
      const el = ref.current!,
        old = live.current;
      const a = x ?? el.clientWidth / 2,
        b = y ?? el.clientHeight / 2,
        z = clamp(old.z * factor, 0.08, 2.4);
      move(a - ((a - old.x) * z) / old.z, b - ((b - old.y) * z) / old.z, z);
    },
    [move],
  );
  useLayoutEffect(() => {
    const el = ref.current!;
    const position = () => {
      if (!target) {
        fit();
        return;
      }
      const z = Math.min(
        1.15,
        el.clientWidth / (W + 64),
        Math.max(100, el.clientHeight - 88) / (H + 104),
      );
      move(
        el.clientWidth / 2 - (target.left + W / 2) * z,
        (el.clientHeight - 64) / 2 - (target.top + H / 2 - 25) * z,
        z,
      );
    };
    position();
    const onResize = position;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        zoom(
          Math.exp(-e.deltaY * 0.005),
          e.clientX - rect.left,
          e.clientY - rect.top,
        );
        return;
      }
      const { x, y, z } = live.current;
      move(
        x - e.deltaX - (e.shiftKey ? e.deltaY : 0),
        y - (e.shiftKey ? 0 : e.deltaY),
        z,
      );
    };
    el.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('resize', onResize);
    return () => {
      el.removeEventListener('wheel', wheel);
      window.removeEventListener('resize', onResize);
    };
  }, [fit, zoom, move, target]);
  const points = () => Array.from(pointers.current.values());
  const end = (id: number) => {
    pointers.current.delete(id);
    if (!pointers.current.size) setDrag(false);
  };
  const onBoard = (id?: string) =>
    id ? board.nodes.find((n) => n.id === id) : null;
  const edges = board.nodes.flatMap((n) => {
    const from = onBoard(n.from);
    if (!from) return [];
    return [{ ...connector(from, n), from, n }];
  });
  const idx = board.index;
  return (
    <div className="work">
      <div
        ref={ref}
        className={'canvas' + (drag ? ' drag' : '')}
        aria-label="Flow canvas"
        role="region"
        tabIndex={0}
        style={{
          backgroundPosition: camera.x + 'px ' + camera.y + 'px',
          backgroundSize:
            Math.max(12, camera.z * 36) +
            'px ' +
            Math.max(12, camera.z * 36) +
            'px',
        }}
        onKeyDown={(e) => {
          if (e.ctrlKey || e.metaKey) return;
          if (e.key === '0') fit(true);
          if (e.key === '=' || e.key === '+') zoom(1.2);
          if (e.key === '-') zoom(1 / 1.2);
          if (e.key.startsWith('Arrow')) {
            e.preventDefault();
            const { x, y, z } = live.current;
            move(
              x +
                (e.key === 'ArrowLeft' ? 90 : e.key === 'ArrowRight' ? -90 : 0),
              y + (e.key === 'ArrowUp' ? 90 : e.key === 'ArrowDown' ? -90 : 0),
              z,
            );
          }
        }}
        onPointerDown={(e) => {
          if (e.button > 1 || pointers.current.size >= 2) return;
          const p = pointers.current;
          p.set(e.pointerId, { x: e.clientX, y: e.clientY });
          moved.current = p.size > 1 || e.button === 1;
          if (e.button === 1) e.preventDefault();
        }}
        onPointerMove={(e) => {
          const p = pointers.current,
            el = e.currentTarget,
            last = p.get(e.pointerId);
          if (!last) return;
          const dx = e.clientX - last.x,
            dy = e.clientY - last.y;
          if (!moved.current && Math.hypot(dx, dy) < 4) return;
          moved.current = true;
          setDrag(true);
          setHover('');
          if (e.buttons && !el.hasPointerCapture(e.pointerId))
            el.setPointerCapture(e.pointerId);
          const [a, b] = points();
          p.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (b) {
            const [c, d] = points(),
              r = el.getBoundingClientRect();
            zoom(
              Math.hypot(c.x - d.x, c.y - d.y) /
                Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
              (a.x + b.x) / 2 - r.left,
              (a.y + b.y) / 2 - r.top,
            );
          }
          const old = live.current;
          move(old.x + dx / (b ? 2 : 1), old.y + dy / (b ? 2 : 1), old.z);
        }}
        onLostPointerCapture={(e) => {
          if (e.target === e.currentTarget) end(e.pointerId);
        }}
        onPointerCancel={(e) => end(e.pointerId)}
        onPointerUp={(e) => end(e.pointerId)}
        onPointerLeave={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) end(e.pointerId);
        }}
      >
        <div
          className="paper"
          style={{
            width: board.width,
            height: board.height,
            transform:
              'translate(' +
              camera.x +
              'px,' +
              camera.y +
              'px) scale(' +
              camera.z +
              ')',
          }}
        >
          {wires && (
            <svg className="wires" width={board.width} height={board.height}>
              <defs>
                {['#89a0ae', '#1957b4'].map((c, i) => (
                  <marker
                    key={i}
                    id={'arr' + i}
                    markerWidth="9"
                    markerHeight="10"
                    refX="7"
                    refY="5"
                    orient="auto"
                  >
                    <path d="M0 1 L8 5 L0 9 Z" fill={c} />
                  </marker>
                ))}
              </defs>
              {edges.map(({ path, x, y, from, n }) => {
                const hot = hover
                  ? hover === n.id || hover === from.id
                  : n.y === 0 && from.y === 0;
                const size = Math.max(74, n.label.length * 9 + 29);
                return (
                  <g key={n.id} className={hot ? 'lit' : ''}>
                    <path
                      d={path}
                      fill="none"
                      markerEnd={hot ? 'url(#arr1)' : 'url(#arr0)'}
                    />
                    <rect
                      x={x - size / 2}
                      y={y - 14}
                      rx={14}
                      width={size}
                      height={28}
                    />
                    <text x={x} y={y + 5} textAnchor="middle">
                      {n.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
          {board.nodes.map((n) => {
            const parent = n.from && byId.get(n.from);
            return (
              <div
                className={target?.id === n.id ? 'node focused' : 'node'}
                data-id={n.id}
                key={n.id}
                style={{ left: n.left, top: n.top, width: W }}
                onPointerEnter={() => !drag && setHover(n.id)}
                onPointerLeave={() => setHover('')}
              >
                <div className="nodeTitle">
                  <span>{number(n.index)}</span>
                  {n.title}
                  <Maximize2 size={17} />
                </div>
                <button
                  className="device"
                  style={{ height: H }}
                  aria-label={'Open ' + n.title}
                  onClick={(e) => {
                    if (!e.detail || !moved.current) open(n);
                  }}
                >
                  <img alt={n.title} draggable={false} src={shot(n)} />
                </button>
                {wires && parent && parent.board !== idx && (
                  <button
                    className="origin"
                    onClick={(e) =>
                      (!e.detail || !moved.current) && open(parent)
                    }
                  >
                    <ArrowUpRight size={15} />
                    {parent.title} · {n.label}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="steps float">
        <button
          title="Previous flow"
          disabled={idx === 0}
          onClick={() => change(idx - 1)}
        >
          <ChevronLeft />
        </button>
        <span>{board.title}</span>
        <button
          title="Next flow"
          disabled={idx === boards.length - 1}
          onClick={() => change(idx + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="guide">
        <Move />
        Drag to pan · Scroll to move · Click to inspect
      </div>
      <div className="zoom float">
        <button title="Zoom out" onClick={() => zoom(0.8)}>
          <Minus />
        </button>
        <button title="Reset view" onClick={() => fit()}>
          {Math.round(camera.z * 100)}%
        </button>
        <button title="Zoom in" onClick={() => zoom(1.25)}>
          <Plus />
        </button>
        <i />
        <button title="Fit flow" onClick={() => fit(true)}>
          <Scan /> Fit
        </button>
      </div>
    </div>
  );
}
