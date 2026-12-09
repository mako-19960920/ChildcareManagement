// 子どもの色の点
// パステルカラーの塗りに、同じ色味の濃い縁を付ける（白い背景で見えにくくならず、子ども同士も見分けやすい）

import { THEME_COLORS } from "@/lib/constants";
import type { ThemeColor } from "@/lib/types";

export function Dot({ color, size = 14 }: { color: ThemeColor; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-full border-solid"
      style={{
        width: size,
        height: size,
        backgroundColor: THEME_COLORS[color].hex,
        borderColor: THEME_COLORS[color].edge,
        borderWidth: size >= 14 ? 2 : 1.5,
      }}
    />
  );
}

type ChildDotsProps = {
  items: { id: number; theme_color: ThemeColor }[];
  /** 表示する最大の数。超えた分は「+1」のように表示する */
  max?: number;
  size?: number;
};

export default function ChildDots({ items, max, size }: ChildDotsProps) {
  const shown = max ? items.slice(0, max) : items;
  const rest = items.length - shown.length;
  return (
    <span className="inline-flex flex-wrap items-center gap-0.5">
      {shown.map((item) => (
        <Dot key={item.id} color={item.theme_color} size={size} />
      ))}
      {rest > 0 && <span className="text-xs leading-none text-sub">+{rest}</span>}
    </span>
  );
}
