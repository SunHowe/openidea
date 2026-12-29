import type { Text } from "@codemirror/state";
import type { LanguageSemantics, SemanticRange } from "./languages";

/** A stream lexer gives us leaf tokens, including complete strings and comments.
 * Keep the whole-file and incremental passes identical. Inspect only the token
 * and its line so the highlighting can be refreshed one edited line at a time. */
export function streamRanges(
  visit: (
    name: string,
    doc: Text,
    from: number,
    to: number,
    mark: (start: number, end: number, cls: string) => void,
  ) => void,
): Pick<LanguageSemantics, "syntaxRanges" | "rangesIn"> {
  const rangesIn: NonNullable<LanguageSemantics["rangesIn"]> = (tree, doc, windows) => {
    const syntax: SemanticRange[] = [];
    const mark = (from: number, to: number, className: string) => {
      if (from < to) syntax.push({ from, to, className, source: "syntax" });
    };
    for (const { from, to } of windows) {
      tree.iterate({
        from,
        to,
        enter(node) {
          if (!node.type.isTop && node.to > from && node.from < to) visit(node.name, doc, node.from, node.to, mark);
        },
      });
    }
    return { syntax, fallback: [] };
  };
  return {
    rangesIn,
    syntaxRanges: (tree, doc) => rangesIn(tree, doc, [{ from: 0, to: doc.length }]).syntax,
  };
}
