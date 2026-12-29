import { registerLanguageSemantics } from "../languages";
import { streamRanges } from "../streamRanges";

const control = new Set([
  "break",
  "do",
  "else",
  "elseif",
  "end",
  "for",
  "function",
  "goto",
  "if",
  "in",
  "repeat",
  "return",
  "then",
  "until",
  "while",
]);

registerLanguageSemantics("lua", {
  tokenClasses({ type, classes, doc, from }) {
    // A table can be a class in a declaration and an ordinary value in
    // expressions. EmmyLua uses "class" for both, including the local binding.
    if (type !== "class" || !classes.includes("cm-sem-type")) return;
    const before = doc.sliceString(Math.max(doc.lineAt(from).from, from - 32), from);
    if (/\blocal\s+$/.test(before) || /^\w+\./.test(doc.sliceString(from, from + 128)))
      classes[classes.indexOf("cm-sem-type")] = "cm-sem-variable";
  },
  ...streamRanges((name, doc, from, to, mark) => {
    if (name === "keyword") {
      if (control.has(doc.sliceString(from, to))) mark(from, to, "cm-sem-lua-control-flow");
      return;
    }
    if (name === "comment") {
      // EmmyLua tags are part of a single comment token. Limit the type match
      // to the annotation itself, leaving a trailing description in comment colour.
      const text = doc.sliceString(from, to);
      const tag = /^---\s*(@(\w+))/.exec(text);
      if (!tag) return;
      let offset = tag[0].length;
      mark(from + offset - tag[1]!.length, from + offset, "cm-sem-doc-tag");
      const kind = tag[2]!;
      if (kind === "field" || kind === "param") {
        const field = /^\s+(?:(?:private|protected|public|package)\s+)?([\w.]+)\??/.exec(text.slice(offset));
        if (!field) return;
        const start = offset + field[0].lastIndexOf(field[1]!);
        mark(from + start, from + start + field[1]!.length, "cm-sem-variable");
        offset += field[0].length;
      } else if (!["class", "type", "return", "alias", "enum"].includes(kind)) return;
      const type = /^\s+([\w.]+)/.exec(text.slice(offset));
      if (!type) return;
      offset += type[0].length;
      mark(from + offset - type[1]!.length, from + offset, "cm-sem-type");
      if (kind === "class") {
        const base = /^(\s*:\s*)([\w.]+)/.exec(text.slice(offset));
        if (base) {
          const colon = from + offset + base[1]!.indexOf(":");
          mark(colon, colon + 1, "cm-sem-punctuation");
          mark(from + offset + base[1]!.length, from + offset + base[0].length, "cm-sem-type");
        }
      }
      return;
    }
    if (name !== "variableName") return;
    // The legacy Lua lexer returns an entire dotted path as one variable.
    const path = doc.sliceString(from, to);
    for (let i = path.indexOf("."); i >= 0; i = path.indexOf(".", i + 1)) {
      mark(from + i, from + i + 1, "cm-sem-punctuation");
    }
    const dot = path.indexOf(".");
    const end = dot < 0 ? to : from + dot;
    if (path === "self" || path.startsWith("self.")) {
      mark(from, end, "cm-sem-self");
      return;
    }
    const before = doc.sliceString(Math.max(doc.lineAt(from).from, from - 32), from);
    if (/\bfunction\s+$/.test(before) && (end < to || doc.sliceString(to, to + 1) === ":"))
      mark(from, end, "cm-sem-type");
  }),
});
