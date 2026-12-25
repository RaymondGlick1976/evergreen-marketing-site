"use client";
import { createContext, useContext, useState } from "react";
import type { Field } from "@puckeditor/core";

export type Photo = { src: string; label: string };
/** The client's own pictures, and how to add one. Filled in by the page builder. */
export const PhotosContext = createContext<{ photos: Photo[]; upload: (file: File) => Promise<Photo> }>({ photos: [], upload: async () => { throw new Error("Uploads aren't available here."); } });

const box: React.CSSProperties = { padding: "10px 12px", border: "1px solid #767676", borderRadius: 4, fontSize: 14, background: "#fff", width: "100%", textAlign: "center", fontWeight: 600, cursor: "pointer" };

function ImageInput({ value, onChange, id, readOnly }: { value: string; onChange: (v: string) => void; id?: string; readOnly?: boolean }) {
  const { photos, upload } = useContext(PhotosContext);
  const [picking, setPicking] = useState(false);
  const [note, setNote] = useState("");
  const add = async (file?: File) => {
    if (!file) return;
    setNote("Uploading");
    try { onChange((await upload(file)).src); setNote(""); setPicking(false); } catch (e) { setNote((e as Error).message); }
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {value ? <img src={value} alt="" style={{ width: "100%", maxHeight: 140, objectFit: "cover", borderRadius: 4 }} /> : null}
      {!readOnly && <button type="button" style={box} aria-expanded={picking} onClick={() => setPicking(!picking)}>{picking ? "Close photos" : value ? "Change photo" : "Choose a photo"}</button>}
      {picking && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, maxHeight: 260, overflow: "auto" }}>
          {photos.map((p) => (
            <button key={p.src} type="button" title={p.label} aria-label={`Use ${p.label}`} onClick={() => { onChange(p.src); setPicking(false); }} style={{ padding: 0, border: p.src === value ? "3px solid #2f6b3f" : "1px solid #c8c8c8", borderRadius: 4, overflow: "hidden", cursor: "pointer", background: "#fff" }}>
              <img src={p.src} alt="" loading="lazy" style={{ display: "block", width: "100%", height: 64, objectFit: "cover" }} />
            </button>
          ))}
          {!photos.length && <p style={{ gridColumn: "1 / -1", fontSize: 13, margin: 0 }}>No photos yet. Upload one below.</p>}
        </div>
      )}
      {!readOnly && (
        <label style={box}>
          Upload a photo
          <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ""; add(f); }} />
        </label>
      )}
      <p role="status" style={{ margin: 0, fontSize: 13 }}>{note}</p>
      {value && !readOnly ? <button type="button" style={{ ...box, border: 0, textDecoration: "underline", padding: 4 }} onClick={() => onChange("")}>Remove photo</button> : null}
      <input id={id} type="text" aria-label="Photo address" value={value ?? ""} readOnly={readOnly} placeholder="Or paste a photo address" onChange={(e) => onChange(e.currentTarget.value)} style={{ width: "100%", padding: "10px 12px", border: "1px solid #c8c8c8", borderRadius: 4, fontSize: 14 }} />
    </div>
  );
}

/** A photo from the client's own pictures, a new upload, or an address. */
export const imageField = (label: string): Field<string> => ({
  type: "custom",
  label,
  render: ({ value, onChange, id, readOnly }) => <ImageInput value={value} onChange={onChange} id={id} readOnly={readOnly} />,
});

export const backgroundField: Field<"white" | "cream" | "dark"> = {
  type: "select",
  label: "Section background",
  options: [
    { label: "White", value: "white" },
    { label: "Cream", value: "cream" },
    { label: "Dark", value: "dark" },
  ],
};

export const columnsField = (values: number[]): Field<number> => ({
  type: "radio",
  label: "Columns",
  options: values.map((v) => ({ label: String(v), value: v })),
});
