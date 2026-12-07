importScripts("design.js");
let pending;
async function refresh() {
  const { designChecked } = await chrome.storage.local.get("designChecked");
  if (Date.now() - designChecked < 300000) return;
  const response = await fetch(MurDesign.raw, { cache: "no-cache", signal: AbortSignal.timeout(8000) });
  if (!response.ok) return;
  const design = await response.json();
  if (MurDesign.valid(design)) await chrome.storage.local.set({ design, designChecked: Date.now() });
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg?.type !== "mur:design") return;
  pending ??= refresh().catch(() => {}).finally(() => { pending = null; });
  pending.then(() => reply(true));
  return true;
});
