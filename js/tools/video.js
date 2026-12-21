// Video editor: trim, crop to a shape, filter, title text, speed and mute, then export.
// The preview and the export are drawn on a canvas; export records that canvas (plus the clip's sound)
// with MediaRecorder, so it runs in real time and the file never leaves the device.
export function initVideo() {
  const $ = id => document.getElementById(id); const cv = $('vcv'); if (!cv) return;
  const g = cv.getContext('2d'), v = document.createElement('video');
  v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
  let url = null, playing = false, recording = null, raf = 0;
  const opt = () => ({ s: Math.max(0, +$('vStart').value || 0), e: +$('vEnd').value || v.duration || 0, aspect: $('vAspect').value, speed: +$('vSpeed').value, filter: $('vFilter').value, text: $('vText').value, pos: $('vPos').value, col: $('vCol').value, mute: $('vMute').checked });
  const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

  function layout() {
    const vw = v.videoWidth || 1280, vh = v.videoHeight || 720, a = $('vAspect').value;
    let W = vw, H = vh;
    if (a !== 'orig') { const [x, y] = a.split(':').map(Number); const r = x / y; if (vw / vh > r) { W = vh * r; H = vh; } else { W = vw; H = vw / r; } }
    const k = Math.min(1, 1920 / Math.max(W, H)); W = Math.round(W * k / 2) * 2; H = Math.round(H * k / 2) * 2;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    return { vw, vh };
  }
  function frame() {
    const o = opt(), { vw, vh } = layout(), W = cv.width, H = cv.height;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (v.readyState >= 2) {
      const s = Math.max(W / vw, H / vh), dw = vw * s, dh = vh * s;
      g.filter = o.filter; g.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh); g.filter = 'none';
    }
    if (o.text) {
      const size = Math.round(Math.min(W, H) * 0.075); g.font = `800 ${size}px Archivo, Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const y = o.pos === 'top' ? H * 0.12 : o.pos === 'mid' ? H * 0.5 : H * 0.86;
      g.lineWidth = size * 0.16; g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineJoin = 'round'; g.strokeText(o.text, W / 2, y, W * 0.92);
      g.fillStyle = o.col; g.fillText(o.text, W / 2, y, W * 0.92);
    }
    if (v.duration) { $('vProg').style.width = `${Math.min(100, ((v.currentTime - o.s) / Math.max(0.1, o.e - o.s)) * 100)}%`; $('vTime').textContent = `${fmt(v.currentTime)} of ${fmt(o.e)} · clip ${fmt(Math.max(0, o.e - o.s))}`; }
  }
  function loop() {
    frame();
    const o = opt();
    if (playing && v.currentTime >= o.e - 0.03) { stopPlay(); if (recording) recording.stop(); }
    if (playing) raf = requestAnimationFrame(loop);
  }
  function startPlay() { const o = opt(); v.playbackRate = o.speed; v.muted = o.mute && !recording; if (v.currentTime < o.s || v.currentTime >= o.e - 0.05) v.currentTime = o.s; playing = true; $('vPlay').textContent = '❚❚ Pause'; return v.play().then(() => { cancelAnimationFrame(raf); loop(); }); }
  function stopPlay() { playing = false; v.pause(); $('vPlay').textContent = '▶ Play'; cancelAnimationFrame(raf); frame(); }

  $('vFile').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(f); v.src = url; $('vMsg').textContent = `Opened ${f.name}.`; $('vDl').hidden = true;
  });
  v.addEventListener('loadedmetadata', () => { $('vStart').value = 0; $('vEnd').value = v.duration.toFixed(1); $('vStart').max = $('vEnd').max = v.duration.toFixed(1); $('vPlay').disabled = $('vExport').disabled = false; v.currentTime = 0; });
  v.addEventListener('seeked', frame); v.addEventListener('loadeddata', frame);
  v.addEventListener('error', () => { $('vMsg').textContent = 'This browser cannot play that video format. Try an MP4 (H.264) or WebM file.'; });
  $('vPlay').addEventListener('click', () => (playing ? stopPlay() : startPlay().catch(() => { })));
  for (const id of ['vAspect', 'vFilter', 'vText', 'vPos', 'vCol']) $(id).addEventListener('input', frame);
  for (const id of ['vStart', 'vEnd']) $(id).addEventListener('change', () => {
    const d = v.duration || 0; let s = Math.min(d, Math.max(0, +$('vStart').value || 0)), en = Math.min(d, Math.max(0, +$('vEnd').value || d));
    if (en <= s + 0.2) en = Math.min(d, s + 0.2); $('vStart').value = s.toFixed(1); $('vEnd').value = en.toFixed(1); if (!playing) v.currentTime = id === 'vStart' ? s : en;
  });

  $('vExport').addEventListener('click', async () => {
    if (recording) return;
    if (!window.MediaRecorder || !cv.captureStream) { $('vMsg').textContent = 'This browser cannot record video. Try Chrome, Edge or Firefox on a computer or Android.'; return; }
    stopPlay(); layout(); frame();
    const o = opt(), stream = cv.captureStream(30);
    if (!o.mute) {
      try { const vs = v.captureStream ? v.captureStream() : v.mozCaptureStream(); vs.getAudioTracks().forEach(t => stream.addTrack(t)); } catch { /* no sound track available */ }
    }
    const types = ['video/mp4;codecs=avc1,mp4a', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    const type = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6e6 }), chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      recording = null; $('vExport').disabled = false; $('vPlay').disabled = false; stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunks, { type: rec.mimeType || 'video/webm' }), ext = /mp4/.test(blob.type) ? 'mp4' : 'webm';
      const a = $('vDl'); if (a.href) URL.revokeObjectURL(a.href);
      a.href = URL.createObjectURL(blob); a.download = `apnamacrosass-edit.${ext}`; a.hidden = false; a.textContent = `⬇ Download (${(blob.size / 1048576).toFixed(1)} MB, ${ext.toUpperCase()})`;
      $('vMsg').textContent = 'Done. Your edited video is ready.';
    };
    recording = rec; $('vExport').disabled = true; $('vPlay').disabled = true;
    $('vMsg').textContent = `Recording… about ${Math.ceil((o.e - o.s) / o.speed)} seconds. Keep this tab open.`;
    v.currentTime = o.s; await new Promise(r => v.addEventListener('seeked', r, { once: true }));
    rec.start(250);
    v.muted = false; v.volume = o.mute ? 0 : 1;
    startPlay().catch(() => { rec.stop(); $('vMsg').textContent = 'Could not play the video for export.'; });
  });
  frame();
}
