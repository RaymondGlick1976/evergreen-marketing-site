"use client";
import { createUsePuck, type Field } from "@puckeditor/core";
import { HERO_STYLES, heroSettings, heroStyleOf, type HeroStyle } from "@/lib/page-drafts";

const usePuckStore = createUsePuck();

/** A tiny drawing of the style, in the page's own colors where it can. */
function Sketch({ id }: { id: HeroStyle["id"] }) {
  const dark = "#24303c", light = "#f3f4f1", photo = "#8fb3cf", hill = "#6f9a63";
  const bg = id === "faded" || id === "title" ? light : dark, ink = bg === light ? "#2b2b2b" : "#fff";
  const words = (x: number, w: number) => <><rect x={x} y="18" width={w} height="6" rx="1" fill={ink} /><rect x={x} y="28" width={w * 0.7} height="3" rx="1" fill={ink} opacity=".5" /><rect x={x} y="37" width={w * 0.4} height="7" rx="2" fill="#2f6b3f" stroke={ink} strokeWidth=".4" /></>;
  const picture = (x: number, y: number, w: number, h: number) => <><rect x={x} y={y} width={w} height={h} fill={photo} /><path d={`M${x} ${y + h} v${-h * 0.3} L${x + w * 0.4} ${y + h * 0.45} L${x + w} ${y + h * 0.75} V${y + h}Z`} fill={hill} /></>;
  return (
    <svg viewBox="0 0 120 60" aria-hidden style={{ display: "block", width: "100%", borderRadius: 4 }}>
      <defs><linearGradient id="hero-fade"><stop offset="0" stopColor={light} /><stop offset="1" stopColor={light} stopOpacity="0" /></linearGradient></defs>
      <rect width="120" height="60" fill={bg} />
      {id === "faded" && <>{picture(54, 0, 66, 60)}<rect x="54" width="42" height="60" fill="url(#hero-fade)" />{words(8, 42)}</>}
      {id === "framed" && <><rect x="72" y="13" width="40" height="32" rx="2" fill="#c9892f" transform="rotate(4 92 29)" />{picture(75, 16, 34, 26)}{words(8, 50)}</>}
      {id === "split" && <>{picture(60, 0, 60, 60)}{words(8, 42)}</>}
      {id === "full" && <>{picture(0, 0, 120, 60)}<rect width="120" height="60" fill="#000" opacity=".5" /><rect x="30" y="16" width="60" height="7" rx="1" fill={ink} /><rect x="40" y="27" width="40" height="3" rx="1" fill={ink} opacity=".7" /><rect x="48" y="36" width="24" height="7" rx="2" fill="#2f6b3f" /></>}
      {id === "title" && <><rect x="16" y="12" width="88" height="8" rx="1" fill={ink} /><rect x="28" y="23" width="64" height="8" rx="1" fill={ink} /><rect x="38" y="36" width="44" height="3" rx="1" fill={ink} opacity=".5" /><rect x="48" y="43" width="24" height="7" rx="2" fill="#2f6b3f" /></>}
    </svg>
  );
}

function Picker() {
  const item = usePuckStore((s) => s.selectedItem);
  const find = usePuckStore((s) => s.getSelectorForId);
  const dispatch = usePuckStore((s) => s.dispatch);
  if (!item) return null;
  const now = heroStyleOf(item.props);
  const pick = (style: HeroStyle) => {
    const selector = find(item.props.id);
    if (selector) dispatch({ type: "replace", destinationIndex: selector.index, destinationZone: selector.zone, data: { ...item, props: { ...item.props, ...heroSettings(style, item.props) } } });
  };
  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
      <legend style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Style</legend>
      <p style={{ margin: "0 0 10px", fontSize: 13, color: "#555" }}>Your words, buttons and photo stay the same.</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {HERO_STYLES.map((s) => (
          <button key={s.id} type="button" aria-pressed={now === s.id} title={s.about} onClick={() => pick(s)}
            style={{ padding: 6, textAlign: "left", background: "#fff", border: now === s.id ? "2px solid #2f6b3f" : "1px solid #c8c8c8", borderRadius: 6, cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
            <Sketch id={s.id} /><span style={{ display: "block", marginTop: 6 }}>{s.name}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Shown first in the Hero's settings. It sets the Hero's other settings, so it saves nothing of its own. */
export const heroStyleField: Field<undefined> = { type: "custom", render: () => <Picker /> };
