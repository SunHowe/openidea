# Cursor Dark Modern

A data-only OpenIDEA theme using the Default Dark Modern palette found in Cursor. It contributes both a workbench theme and an editor scheme. No executable code or permissions are required.

## Use

1. In **Settings → Plugins**, install the local `.oiplugin` package.
2. Choose **Cursor Dark Modern** in **Settings → Appearance** and keep **Editor → Color Scheme** on **Theme default**. To keep your current window colours, select **Cursor Dark Modern** only under **Editor → Color Scheme**.
3. For gold, orchid and blue brackets, enable **Editor → Color Scheme → Language Defaults → Rainbow brackets** with three colours. Leave **Semantic highlighting** (rainbow identifiers) off to preserve variable colours. The plugin leaves both preferences unchanged.

For full C# and Lua support use the accompanying OpenIDEA build. Older builds can use the base palette but may lack the extra roles. C# uses a separate colour for `using` and distinguishes constructors, types and XML documentation tags. Lua distinguishes flow keywords, `self`, method owners, fields and LuaDoc annotations. The editor uses syntax information while the language server starts. Project-specific symbols still benefit from a working Roslyn or Lua server.

## Build

Run from the repository root with the OpenIDEA plugin CLI on your path.

```sh
openidea-plugin check plugins/cursor-dark-modern
openidea-plugin pack plugins/cursor-dark-modern --out cursor-dark-modern.oiplugin
openidea-plugin check cursor-dark-modern.oiplugin
```

The editor palette is in `themes/cursor-dark-modern.scheme.json`. The optional tokens `--syn-csharp-using`, `--syn-lua-control-flow` and `--syn-lua-property` fall back to the regular keyword and property colours in schemes that omit them.
