import { EditorState } from "@codemirror/state";
import { syntaxTree } from "@codemirror/language";
import { describe, expect, it } from "vitest";
import { findLanguageDescription, loadSupport } from "../../core/cm/languages";
import { languageSemantics, semanticRanges } from "./index";
import "./csharp";
import "./lua";

async function highlight(language: "lua" | "csharp", lines: string[], classes: Array<[number, string]> = []) {
  const [mode, file] = language === "lua" ? ["Lua", "View.lua"] : ["C#", "View.cs"];
  const support = await loadSupport(findLanguageDescription(mode, file)!);
  const state = EditorState.create({ doc: lines.join("\n"), extensions: [support!] });
  const doc = state.doc;
  const tree = syntaxTree(state);
  const provider = languageSemantics(language)!;
  const full = provider.syntaxRanges!(tree, doc, new Map());
  const partial = lines.flatMap((_, i) => provider.rangesIn!(tree, doc, [doc.line(i + 1)]).syntax);
  expect(partial).toEqual(full);
  const data = classes.flatMap(([line, word]) => [line, lines[line]!.indexOf(word), word.length, 0, 0]);
  const marks = semanticRanges(doc, { tokenTypes: ["class"], tokenModifiers: [], data }, false, language, tree);
  return (line: number) =>
    marks
      .filter((m) => doc.lineAt(m.from).number === line + 1)
      .map((m) => [doc.sliceString(m.from, m.to), m.className]);
}

describe("stream lexer and server colours", () => {
  it("keeps LuaDoc fields, qualified types and everyday comments distinct without a server", async () => {
    const marks = await highlight("lua", [
      "---@class Panel : Base",
      "---@field private root? UI.Node description",
      "---@type UI.Node",
      "-- function self:plain()",
      'local s = "---@type Fake"',
    ]);
    expect(marks(0)).toEqual([
      ["@class", "cm-sem-doc-tag"],
      ["Panel", "cm-sem-type"],
      [":", "cm-sem-punctuation"],
      ["Base", "cm-sem-type"],
    ]);
    expect(marks(1)).toEqual([
      ["@field", "cm-sem-doc-tag"],
      ["root", "cm-sem-variable"],
      ["UI.Node", "cm-sem-type"],
    ]);
    expect(marks(2)).toEqual([
      ["@type", "cm-sem-doc-tag"],
      ["UI.Node", "cm-sem-type"],
    ]);
    expect(marks(3)).toEqual([]);
    expect(marks(4)).toEqual([]);
  });

  it("colours a table by its use even when EmmyLua sends class for every occurrence", async () => {
    const marks = await highlight(
      "lua",
      ["local Panel = define()", "function Panel:show()", "  Panel.base.show(self)", "  self.name = 'test'", "end"],
      [
        [0, "Panel"],
        [1, "Panel"],
        [2, "Panel"],
      ],
    );
    expect(marks(0)).toContainEqual(["Panel", "cm-sem-variable"]);
    expect(marks(1)).toEqual([
      ["function", "cm-sem-lua-control-flow"],
      ["Panel", "cm-sem-type"],
    ]);
    expect(marks(2)).toContainEqual(["Panel", "cm-sem-variable"]);
    expect(marks(2)).toContainEqual(["self", "cm-sem-self"]);
    expect(marks(3)).toContainEqual(["self", "cm-sem-self"]);
    expect(marks(4)).toEqual([["end", "cm-sem-lua-control-flow"]]);
  });

  it("distinguishes C# XML markup and imports from lookalikes in strings and ordinary comments", async () => {
    const marks = await highlight("csharp", [
      "using System.Text;",
      '/// <param name="x">text</param>',
      "// <summary>",
      'var s = "/// <summary>";',
    ]);
    expect(marks(0)).toEqual([
      ["using", "cm-sem-csharp-using"],
      ["System", "cm-sem-namespace"],
      ["Text", "cm-sem-namespace"],
    ]);
    expect(marks(1).map(([text]) => text)).toEqual(["<", "param", ">", "</", "param", ">"]);
    expect(marks(2)).toEqual([]);
    expect(marks(3)).toEqual([]);
  });

  it("uses the declaration colour for a Roslyn constructor, keeping instantiations and attributes as types", async () => {
    const marks = await highlight(
      "csharp",
      ["class Panel {", "  public Panel(int size) {}", "  object x = new Panel(1);", "  [Panel(1)]", "}"],
      [
        [0, "Panel"],
        [1, "Panel"],
        [2, "Panel"],
        [3, "Panel"],
      ],
    );
    expect(marks(1)).toContainEqual(["Panel", "cm-sem-function cm-sem-declaration"]);
    for (const line of [0, 2, 3]) expect(marks(line)).toContainEqual(["Panel", "cm-sem-type"]);
  });
});
