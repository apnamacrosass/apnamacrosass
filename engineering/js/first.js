// Runs before the page is painted. When the address asks for a part of the list (#t=litho, #q=euv …), all cards would appear for a
// moment and then most of them would vanish. So the list waits until engineering.js has chosen the right ones, 3 seconds at most.
if (/[#&][tgqck]=[^&]/.test(location.hash)) {
  document.documentElement.classList.add('en-wait');
  setTimeout(() => document.documentElement.classList.remove('en-wait'), 3000);
}
