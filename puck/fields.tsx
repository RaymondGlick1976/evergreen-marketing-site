import type { Field } from "@puckeditor/core";

/** Image URL field with a small preview. Accepts /images/x.jpg or a full https:// URL. */
export const imageField = (label: string): Field<string> => ({
  type: "custom",
  label,
  render: ({ value, onChange, id, readOnly }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <input
        id={id}
        type="text"
        value={value ?? ""}
        readOnly={readOnly}
        placeholder="/images/photo.jpg or https://..."
        onChange={(e) => onChange(e.currentTarget.value)}
        style={{ width: "100%", padding: "10px 12px", border: "1px solid #c8c8c8", borderRadius: 4, fontSize: 14 }}
      />
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" style={{ width: "100%", maxHeight: 120, objectFit: "cover", borderRadius: 4 }} />
      ) : null}
    </div>
  ),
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
