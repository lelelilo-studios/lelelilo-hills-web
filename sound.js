const V = new URL(import.meta.url).searchParams.get('v');
let ctx = null, node = null, module = null, making = false;
const kept = [];
fetch(`pkg/sound.wasm?v=${V}`).then(r => r.arrayBuffer()).then(b => { module = b; }).catch(() => {});
async function open() {
  if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); return; }
  if (making || !module) return;
  making = true;
  try {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older */ }
    const c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    c.resume().catch(() => {});
    ctx = c;
    await c.audioWorklet.addModule(`sound-worklet.js?v=${V}`);
    node = new AudioWorkletNode(c, 'hills', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { module } });
    node.connect(c.destination);
    for (const v of kept) node.port.postMessage(v);
    kept.length = 0;
  } catch { /* the game goes on without sound */ }
}
for (const t of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(t, open, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
window.hillsSound = {
  tell: (tone, cues) => { if (node && ctx.state === 'running') node.port.postMessage({ tone, cues }); },
  voice: (line, voice) => { const v = { line, voice }; if (node) node.port.postMessage(v, [voice.buffer]); else kept.push(v); },
  state: () => ctx ? ctx.state : 'none',
};
