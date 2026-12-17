/** パス → OGP画像のファイル名キー(/stocks/9201 → stocks-9201、/ → home) */
export function ogKeyFromPath(p: string): string {
  const key = p.replace(/^\/+|\/+$/g, "").replace(/\//g, "-");
  return key === "" ? "home" : key;
}
