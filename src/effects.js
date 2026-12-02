// Les effets (/effect) du joueur de cette fenêtre : vitesse, lenteur, saut, régénération, poison,
// flétrissement, soin et dégâts instantanés, saturation, faim, lévitation, chute lente, vision
// nocturne, cécité, respiration aquatique, résistance, résistance au feu.
//
// Chacun a un niveau (amp : 0 = niveau I) et une durée (Infinity : pour toujours). Ils agissent par
// des multiplicateurs lus par player.js (speedK, jumpK, fallK) et survival.js (damageK, fireProof),
// et par de petits coups réguliers (régénération, poison…). En ligne, l'hôte envoie l'effet au joueur
// visé, qui l'applique chez lui (voir main.js, message cx).
export const EFFECT_NAMES = {
  speed: 'Vitesse', slowness: 'Lenteur', jump_boost: 'Saut amélioré', regeneration: 'Régénération', poison: 'Poison', wither: 'Flétrissement',
  instant_health: 'Soin instantané', instant_damage: 'Dégâts instantanés', saturation: 'Saturation', hunger: 'Faim', levitation: 'Lévitation',
  slow_falling: 'Chute lente', night_vision: 'Vision nocturne', blindness: 'Cécité', water_breathing: 'Respiration aquatique', resistance: 'Résistance',
  fire_resistance: 'Résistance au feu',
};
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const BAD = new Set(['slowness', 'poison', 'wither', 'instant_damage', 'hunger', 'blindness', 'levitation']);
// (chaque combien de secondes un effet régulier agit, selon son niveau ; comme Minecraft, à peu près)
const period = (base, amp) => Math.max(0.25, base / 2 ** amp);

export class Effects {
  // g : { player, survival, maxHealth, maxHunger, airTime, onChange(list), visuals(nightVision, blindness) }
  constructor(g) { this.g = g; this.list = new Map(); this.t = new Map(); this.hudT = 0; }
  has(id) { return this.list.has(id); }
  give(id, secs, amp = 0, hide = false) {
    if (!EFFECT_NAMES[id]) return 'effet inconnu';
    const { survival: s } = this.g;
    // (instantanés : tout de suite)
    if (id === 'instant_health') { if (s.on) s.heal(4 * 2 ** Math.min(amp, 6)); return null; }
    if (id === 'instant_damage') { if (s.on) s.damage(6 * 2 ** Math.min(amp, 6)); return null; }
    if (secs <= 0) { this.clear(id); return null; }
    const old = this.list.get(id);
    // (comme Minecraft : un niveau plus faible ne remplace pas un plus fort)
    if (old && old.amp > amp) return null;
    this.list.set(id, { amp, left: secs, total: secs, hide });
    this.t.set(id, 0);
    this.apply();
    return null;
  }
  clear(id = null) {
    if (id) { this.list.delete(id); this.t.delete(id); } else { this.list.clear(); this.t.clear(); }
    this.apply();
  }
  // Les multiplicateurs, à chaque changement
  apply() {
    const { player: p, survival: s } = this.g, L = this.list, amp = (id) => (L.has(id) ? L.get(id).amp + 1 : 0);
    p.speedK = Math.max(0.05, (1 + 0.2 * amp('speed')) * (1 - Math.min(0.9, 0.15 * amp('slowness'))));
    p.jumpK = L.has('jump_boost') ? Math.sqrt(1 + 0.75 * amp('jump_boost')) : 1;
    p.fallK = L.has('levitation') ? 0 : L.has('slow_falling') ? 0.12 : 1;
    s.damageK = Math.max(0, 1 - 0.2 * amp('resistance'));
    s.fireProof = L.has('fire_resistance');
    this.g.visuals?.(L.has('night_vision'), L.has('blindness'));
    this.g.onChange?.(this.view());
  }
  // Ce qu'affiche le HUD : [{ id, name, level, left, bad }]
  view() {
    return [...this.list].filter(([, e]) => !e.hide).map(([id, e]) => ({ id, name: EFFECT_NAMES[id], level: ROMAN[e.amp] || e.amp + 1, left: e.left, bad: BAD.has(id) }));
  }
  save() { return [...this.list].map(([id, e]) => [id, e.amp, Number.isFinite(e.left) ? e.left : -1, e.hide ? 1 : 0]); }
  load(l) {
    this.list.clear();
    this.t.clear();
    if (Array.isArray(l)) for (const [id, amp, left, hide] of l) if (EFFECT_NAMES[id] && Number.isFinite(amp)) this.list.set(id, { amp, left: left < 0 ? Infinity : left, total: left < 0 ? Infinity : left, hide: !!hide });
    this.apply();
  }
  tick(dt) {
    if (!this.list.size) return;
    const { player: p, survival: s } = this.g;
    let gone = false;
    for (const [id, e] of this.list) {
      e.left -= dt;
      if (e.left <= 0) { this.list.delete(id); this.t.delete(id); gone = true; continue; }
      // (les effets réguliers)
      const t = (this.t.get(id) || 0) + dt;
      this.t.set(id, t);
      const every = (base) => { const k = period(base, e.amp); if (t >= k) { this.t.set(id, t - k); return true; } return false; };
      if (!s.on) continue;
      if (id === 'regeneration' && every(2.5)) s.heal(1);
      else if (id === 'poison' && every(1.25) && s.health > 1) s.damage(1);
      else if (id === 'wither' && every(2)) s.damage(1);
      else if (id === 'hunger' && every(1)) { s.hunger = Math.max(0, s.hunger - 0.25 * (e.amp + 1)); s.renderHunger?.(); }
      else if (id === 'saturation' && every(1)) { s.hunger = Math.min(this.g.maxHunger, s.hunger + e.amp + 1); s.renderHunger?.(); }
      if (id === 'water_breathing') { s.air = this.g.airTime; s.drown = 0; }
    }
    // (lévitation : on monte doucement ; chute lente : on descend sans se faire mal)
    if (this.list.has('levitation') && !p.fly) { p.vel.y = 0.9 * (this.list.get('levitation').amp + 1); s.airTop = null; }
    if (this.list.has('slow_falling') && !p.fly) { if (p.vel.y < -2) p.vel.y = -2; s.airTop = null; }
    if (gone) this.apply();
    else if ((this.hudT += dt) >= 1) { this.hudT = 0; this.g.onChange?.(this.view()); }
  }
}
