// Keeps the screen on while an exercise runs. Returns a function that gives it free again; browsers without this simply go on as usual.
export function awake() { let lock, over = false; navigator.wakeLock?.request('screen').then(l => { if (over) l.release(); else lock = l; }).catch(() => {}); return () => { over = true; lock?.release().catch(() => {}); }; }
export const left = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; // 95 seconds are 1:35
