// Thread de travail : génère les chunks et construit leurs maillages en parallèle
// du jeu, pour que le thread principal ne fasse que la physique et l'affichage.
// Le premier message : les contenus des mods (voir mods.js ; un thread ne lit pas le localStorage).
// Le code du jeu n'est chargé qu'après (les blocs des mods doivent y être dès le départ) ; les
// messages arrivés entre-temps attendent.
let handle = null;
const waiting = [];

function run(msg) {
  try {
    const out = handle(msg);
    if (out) self.postMessage(out[0], out[1]);
  } catch (err) {
    // on prévient le thread principal pour qu'il ne reste pas en attente
    self.postMessage({ type: 'error', job: msg.job, error: String(err && err.stack || err) });
  }
}

self.onmessage = async (e) => {
  const msg = e.data;
  if (msg?.type === 'boot') {
    self.__HEXA_MODS = Array.isArray(msg.mods) ? msg.mods : [];
    const { createJobHandler } = await import('./jobs.js?v=1.2.0-mx5oyu98');
    handle = createJobHandler();
    for (const m of waiting.splice(0)) run(m);
    return;
  }
  if (!handle) { waiting.push(msg); return; }
  run(msg);
};
