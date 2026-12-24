// Entry of the pages for one tool (sheets, docs, mail, files, code, templates): only the code that page needs is loaded.
const APPS = { sheetApp: ['./sheet.js', 'initSheet'], docApp: ['./doc.js', 'initDoc'], mailApp: ['./mail.js', 'initMail'], calApp: ['./calendar.js', 'initCalendar'], driveApp: ['./drive.js', 'initDrive'], playApp: ['./play.js', 'initPlay'], devApp: ['./dev.js', 'initDev'], tplApp: ['./library.js', 'initLibrary'] };
for (const [id, [file, fn]] of Object.entries(APPS)) {
  const box = document.getElementById(id); if (!box) continue;
  box.innerHTML = '<p class="note">Loading…</p>'; box.setAttribute('aria-busy', 'true'); // css/pages.css keeps the place of a busy box, so nothing jumps
  import(file).then(m => m[fn]()).catch(e => { console.error(`${id} failed to start:`, e); box.innerHTML = '<p class="warnbox">This tool could not be loaded. Check your internet connection and reload the page.</p>'; }).finally(() => box.removeAttribute('aria-busy'));
}
