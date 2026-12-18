const foreground = "#bcbec4";
export const obsidianDarkTheme = {
  name: "vault-dark", type: "dark",
  colors: { "editor.background": "#1e1f22", "editor.foreground": foreground },
  tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "#7a7e85" } },
    { scope: ["keyword", "storage", "constant.language"], settings: { foreground: "#cf8e6d" } },
    { scope: ["entity.name.function", "support.function"], settings: { foreground: "#56a8f5" } },
    { scope: ["variable.other.property", "variable.other.member", "support.type.property-name"], settings: { foreground: "#c77dbb" } },
    { scope: ["constant.numeric"], settings: { foreground: "#2aacb8" } },
    { scope: ["string"], settings: { foreground: "#6aab73" } },
    { scope: ["meta.annotation", "storage.type.annotation", "entity.name.type.annotation"], settings: { foreground: "#b3ae60" } },
    { scope: ["entity.name.tag"], settings: { foreground: "#d5b778" } }
  ]
};
