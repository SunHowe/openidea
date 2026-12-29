import { afterEach, describe, expect, it, vi } from "vitest";
import { EditorView } from "@codemirror/view";
import { IpcError, type SemanticTokens } from "@/platform/ipc";
import { deferred } from "@/test/deferred";
import { lspDoc } from "../lsp";
import "./csharp";
import { semanticExtension } from "./index";

const ask = vi.hoisted(() => vi.fn<() => Promise<SemanticTokens | null>>());
vi.mock("../lsp", async (original) => ({ ...(await original<typeof import("../lsp")>()), lspRequest: ask }));

const empty = { tokenTypes: ["property"], tokenModifiers: [], data: [] };
const ready = { ...empty, data: [0, 0, 4, 0, 0] };
let view: EditorView;

function open(language: string) {
  vi.useFakeTimers();
  view = new EditorView({
    parent: document.body,
    doc: "name",
    extensions: [lspDoc.of({ doc: 97, language, uiMode: null, path: "/demo", readOnly: false }), semanticExtension()],
  });
}

afterEach(() => {
  view.destroy();
  ask.mockReset();
  vi.useRealTimers();
});

describe("initial semantic colours", () => {
  it.each(["csharp", "lua"])(
    "recovers on an idle %s document without an edit or a server refresh",
    async (language) => {
      ask
        .mockResolvedValueOnce(empty)
        .mockRejectedValueOnce(
          new IpcError({ kind: "protocol", message: "server: textDocument/semanticTokens/full timed out" }),
        )
        .mockResolvedValue(ready);
      open(language);
      await vi.advanceTimersByTimeAsync(60000);
      expect(ask).toHaveBeenCalledTimes(3);
      expect(view.dom.querySelector(".cm-sem-property")?.textContent).toBe("name");
    },
  );

  it("bounds retries even if the server always returns an empty token array", async () => {
    ask.mockResolvedValue(empty);
    open("lua");
    // Let the initial parse-tree refresh run before counting the startup retries.
    await vi.advanceTimersByTimeAsync(1000);
    ask.mockClear();
    await vi.advanceTimersByTimeAsync(90000);
    expect(ask).toHaveBeenCalledTimes(3);
  });

  it("does not poll for a missing provider", async () => {
    ask.mockResolvedValue(null);
    open("lua");
    await vi.advanceTimersByTimeAsync(1000);
    ask.mockClear();
    await vi.advanceTimersByTimeAsync(60000);
    expect(ask).not.toHaveBeenCalled();
  });

  it("cancels the pending retry as soon as the editor closes", async () => {
    ask.mockResolvedValue(empty);
    open("csharp");
    await vi.advanceTimersByTimeAsync(0);
    view.destroy();
    await vi.advanceTimersByTimeAsync(60000);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("does not let a delayed empty answer erase a newer one", async () => {
    const late = deferred<SemanticTokens>();
    ask.mockReturnValueOnce(late.promise).mockResolvedValue(ready);
    open("lua");
    view.dispatch({ changes: { from: 4, insert: " " } });
    await vi.advanceTimersByTimeAsync(750);
    late.resolve(empty);
    await vi.advanceTimersByTimeAsync(60000);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(view.dom.querySelector(".cm-sem-property")?.textContent).toBe("name");
  });
});
