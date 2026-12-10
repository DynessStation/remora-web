// Membersihkan HTML dari editor teks admin: hanya tag & atribut aman yang lolos.
const TAGS = new Set(["p", "br", "b", "strong", "i", "em", "u", "s", "ul", "ol", "li", "a", "h3", "h4", "h5", "span", "blockquote"]);

export function rich(html: unknown): string {
  return String(html ?? "")
    .replace(/<(script|style|iframe|object|embed|svg|math)[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (m, tag: string, attrs: string) => {
      const t = tag.toLowerCase();
      if (!TAGS.has(t)) return "";
      if (m.startsWith("</")) return `</${t}>`;
      if (t === "a") {
        const href = /href\s*=\s*"([^"]*)"/i.exec(attrs)?.[1] ?? "";
        const safe = /^(https?:|mailto:|tel:|\/|#)/i.test(href) ? href.replace(/"/g, "&quot;") : "#";
        const ext = /^https?:/i.test(safe) && !/remora\.co\.id/i.test(safe);
        return `<a href="${safe}"${ext ? ' target="_blank" rel="noopener"' : ""}>`;
      }
      if (t === "li" && /data-list="ordered"/.test(attrs)) return "<li>";
      return `<${t}>`;
    });
}

export const plain = (v: unknown) => String(v ?? "").trim();
export const fa = (v: unknown) => {
  const s = plain(v) || "fa-check";
  return s.includes("fab") ? `fab ${s.replace(" fab", "")}` : `fa ${s}`;
};
export const list = <T = Record<string, unknown>>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
