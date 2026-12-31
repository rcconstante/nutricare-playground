import groups from './screens.json';
import { flows, links } from './flows';
export { roles, names } from './flows';
export const W = 282,
  H = 596;
const dx = 468,
  dy = 786,
  pad = 80;
export const number = (i: number) => String(i + 1).padStart(2, '0');
const captures = new Map(
  groups.flatMap((g) =>
    g.screens.map((s) => [s.id, { ...s, role: g.role }] as const),
  ),
);
const used = new Set<string>();
export const boards = flows.map(({ role, title, rows }, index) => {
  const nodes = rows.flatMap((row, y) =>
    row.map(([id, from, label], x) => {
      const screen = captures.get(id);
      if (!screen || screen.role !== role || used.has(id))
        throw new Error('Invalid screen assignment: ' + id);
      used.add(id);
      return {
        ...screen,
        role,
        board: index,
        index: used.size - 1,
        from,
        label: label || '',
        x,
        y,
        left: pad + x * dx,
        top: 100 + y * dy,
      };
    }),
  );
  return {
    role,
    title,
    nodes,
    index,

    width: pad * 2 + W + (Math.max(...rows.map((row) => row.length)) - 1) * dx,
    height: rows.length * dy,
  };
});
export type Board = (typeof boards)[number];
export type Frame = Board['nodes'][number];
export const frames = boards.flatMap((b) => b.nodes);
export const byId = new Map(frames.map((f) => [f.id, f]));
if (used.size !== captures.size) throw Error('Unmapped screenshots');
for (const n of frames)
  for (const id of [n.from, ...(links[n.id] || [])])
    if (id && !byId.has(id)) throw Error('Broken flow: ' + id);
export function neighbors(n: Frame) {
  return [
    ...new Set([
      ...frames.filter((f) => f.from === n.id).map((f) => f.id),
      ...(links[n.id] || []),
    ]),
  ].map((k) => byId.get(k)!);
}
declare global {
  interface Window {
    assets?: Record<string, string>;
  }
}
export const asset = (path: string) =>
  (typeof window !== 'undefined' && window.assets?.[path]) || path;
export const shot = (node: Frame, part = 1) =>
  asset('/screens/' + node.id + (part === 1 ? '' : '-' + part) + '.webp');
export function connector(a: Frame, b: Frame) {
  const sx = a.left + W / 2,
    sy = a.top + H / 2,
    ex = b.left + W / 2,
    ey = b.top + H / 2;
  if (a.y === b.y && Math.abs(b.x - a.x) === 1) {
    const d = Math.sign(ex - sx);
    return {
      path: 'M' + (sx + (d * W) / 2) + ' ' + sy + ' H' + (ex - d * (W / 2 + 6)),
      x: (sx + ex) / 2,
      y: sy,
    };
  }
  const sign = b.y < a.y ? -1 : 1;
  const y1 = sy + (sign * H) / 2,
    y2 = ey - sign * (H / 2 + (sign === 1 ? 54 : 8));
  if (Math.abs(a.y - b.y) === 1) {
    const mid = (y1 + y2) / 2;
    return {
      path: `M${sx} ${y1} C${sx} ${mid},${ex} ${mid},${ex} ${y2}`,
      x: ex,
      y: y2 - sign * 27,
    };
  }
  const lane = a.left + (b.x < a.x ? -75 : W + 75),
    ty = b.top - 128;
  const cy = a.y === b.y ? a.top - 110 : y1 + sign * 58;
  return {
    path: `M${sx} ${a.y === b.y ? a.top - 45 : y1} V${cy} H${lane} V${ty} H${ex} V${b.top - 54}`,
    x: ex,
    y: b.top - 81,
  };
}
