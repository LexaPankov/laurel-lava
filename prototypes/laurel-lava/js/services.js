/* Services: crowd data provider, persistence, geolocation helpers. */
(function (MTT) {
  /* ---------- Crowd data provider ----------
   * Interface every provider implements:
   *   name: string, isDemo: boolean
   *   getLevel(experience, date) -> Promise<{ occupancy: 0..1, visitorsPerHour,
   *       capacityPerHour, level: 'low'|'moderate'|'high'|'full', source }>
   * MockCrowdProvider follows the briefing's indicative pattern for PR 22
   * (quiet weekdays, locals at weekends). It is NOT real data. A future
   * provider (e.g. counts from a regional system, if access is granted) only
   * has to implement the same method and be assigned to MTT.crowd. */
  const MockCrowdProvider = {
    name: 'Demo data (simulated)',
    isDemo: true,
    async getLevel(exp, date) {
      const p = exp.crowdProfile || { capacityPerHour: 100, weekday: 0.3, weekend: 0.6, peakHours: [11, 16] };
      const day = date.getDay();
      const h = date.getHours() + date.getMinutes() / 60;
      const weekend = day === 0 || day === 6;
      let occ = weekend ? p.weekend : p.weekday;
      const [a, b] = p.peakHours;
      if (h >= a && h <= b) occ *= 1.15; else if (h < 8 || h > 19) occ *= 0.3; else occ *= 0.7;
      occ = Math.min(1.1, occ);
      return {
        occupancy: occ,
        capacityPerHour: p.capacityPerHour,
        visitorsPerHour: Math.round(occ * p.capacityPerHour),
        level: MTT.levelFor(occ),
        source: this.name
      };
    }
  };
  MTT.levelFor = (occ) => (occ >= 1 ? 'full' : occ >= 0.7 ? 'high' : occ >= 0.4 ? 'moderate' : 'low');
  MTT.crowd = MockCrowdProvider;

  /* ---------- Persistence (localStorage, with in-memory fallback) ---------- */
  const KEY = 'mtt.progress.v1';
  let mem = null;
  const blank = () => ({
    selected: null,
    demoMode: false,
    simDay: 'auto', // 'auto' | 'weekday' | 'weekend' (demo only)
    exp: {}, // per experience: { chapters:{id:{unlockedAt,completedAt,points,bonus}}, missions:{}, rewards:{}, photos:0, completedAt }
    log: []
  });
  MTT.store = {
    load() {
      try { mem = JSON.parse(localStorage.getItem(KEY)) || blank(); } catch (e) { mem = mem || blank(); }
      return mem;
    },
    save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* storage unavailable: keep in memory */ } },
    reset() { const m = this.state; Object.keys(m).forEach((k) => delete m[k]); Object.assign(m, blank()); this.save(); return m; },
    get state() { return mem || this.load(); }
  };

  /* ---------- Geolocation ---------- */
  MTT.distanceM = function (lat1, lon1, lat2, lon2) {
    const R = 6371000, toR = (d) => (d * Math.PI) / 180;
    const dLat = toR(lat2 - lat1), dLon = toR(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toR(lat1)) * Math.cos(toR(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  };
  /* Nearest point of a chapter (chapters may have several unlock points). */
  MTT.nearestPoint = function (chapter, lat, lon) {
    let best = null;
    for (const p of chapter.points) {
      const d = MTT.distanceM(lat, lon, p.lat, p.lon);
      if (!best || d < best.d) best = { p, d };
    }
    return best;
  };
})(window.MTT);

/* ---------- Photo storage (IndexedDB, in-memory fallback) ----------
 * Photos are Blobs: too big for localStorage. One latest photo per chapter. */
(function (MTT) {
  const DB = 'mtt-photos', STORE = 'photos';
  const mem = new Map();
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res) => {
      try {
        const r = indexedDB.open(DB, 1);
        r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'key' });
        r.onsuccess = () => res(r.result);
        r.onerror = () => res(null);
      } catch (e) { res(null); }
    });
    return dbp;
  }
  function tx(d, mode, fn) {
    return new Promise((res) => {
      try { const t = d.transaction(STORE, mode); const out = fn(t.objectStore(STORE)); t.oncomplete = () => res(out && out.result); t.onerror = () => res(null); }
      catch (e) { res(null); }
    });
  }
  MTT.photos = {
    async put(expId, chId, blob, filterId) {
      const rec = { key: `${expId}/${chId}`, expId, chId, filterId, blob, at: Date.now() };
      mem.set(rec.key, rec);
      const d = await db(); if (d) await tx(d, 'readwrite', (s) => s.put(rec));
      return rec;
    },
    async all(expId) {
      const d = await db();
      let list = d ? await tx(d, 'readonly', (s) => s.getAll()) : null;
      if (!list) list = [...mem.values()];
      return list.filter((r) => !expId || r.expId === expId);
    },
    async clear() { mem.clear(); const d = await db(); if (d) await tx(d, 'readwrite', (s) => s.clear()); }
  };
})(window.MTT);
