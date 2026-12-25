// The camera: turns the picture on the screen into a file. Nothing leaves the computer unless the player shares it.
export const POSES = [['', 'Natural'], ['wave', 'Wave'], ['joy', 'Cheer'], ['folded', 'Arms folded'], ['hip', 'Hand on hip'], ['look', 'Far view'], ['jig', 'Dance'], ['stretch', 'Stretch'], ['win', 'Victory'], ['carry', 'Shoulder arms'], ['salute', 'Salute'], ['inspect', 'Check the edge']];
export const poseUse = { wave: 'left', hip: 'left', look: 'left', joy: 'both', folded: 'both', jig: 'both', stretch: 'both', win: 'arm', carry: 'arm', salute: 'arm', inspect: 'arm' };

export function develop(canvas, sharp) { // must run right after a frame was drawn
  const k = Math.max(1, Math.ceil(1000 / Math.max(canvas.width, canvas.height))), c = document.createElement('canvas'), w = c.width = canvas.width * k, h = c.height = canvas.height * k, x = c.getContext('2d');
  x.fillStyle = '#17181a'; x.fillRect(0, 0, w, h); x.imageSmoothingEnabled = sharp; x.drawImage(canvas, 0, 0, w, h);
  const s = Math.max(15, Math.round(Math.min(w, h) * .03)), pad = Math.round(s * .8); x.textAlign = 'right'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.strokeStyle = '#1a1216'; x.lineWidth = s * .28;
  const line = (t, size, y, color) => { x.font = `500 ${size}px Mitr, sans-serif`; x.strokeText(t, w - pad, y); x.fillStyle = color; x.fillText(t, w - pad, y); };
  line('hyperloot-homestead.pages.dev', Math.round(s * .62), h - pad, '#fff3dc'); line('HyperLoot Homestead', s, h - pad - s * .85, '#ffc84a');
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

export function makeAlbum(card, { hear, back }) { // shows the picture, and saves, copies or shares it
  let url = '', file = null; const note = (t) => { card.querySelector('p').textContent = t; };
  const close = () => { card.hidden = true; card.innerHTML = ''; if (url) URL.revokeObjectURL(url); url = ''; file = null; };
  function show(blob) {
    close(); if (!blob) { card.innerHTML = '<p role="status">This browser could not make the picture.</p><div><button data-do="back">Back</button></div>'; card.hidden = false; return; }
    const d = new Date(), two = (n) => String(n).padStart(2, '0'); file = new File([blob], `hyperloot-homestead-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.png`, { type: 'image/png' }); url = URL.createObjectURL(file);
    let share = false; try { share = !!navigator.canShare?.({ files: [file] }); } catch {} const copy = !!(navigator.clipboard?.write && self.ClipboardItem);
    card.innerHTML = `<img alt="Your photo"><p role="status"></p><div><button data-do="save" class="can">Save</button>${copy ? '<button data-do="copy">Copy</button>' : ''}${share ? '<button data-do="share">Share</button>' : ''}<button data-do="back">Take another</button></div>`; card.querySelector('img').src = url; card.hidden = false; card.querySelector('button').focus();
  }
  card.onclick = async (e) => {
    const what = e.target.closest('button')?.dataset.do; if (!what) return; hear('click');
    if (what === 'back') { close(); back(); }
    else if (what === 'save') { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); note('Saved to your downloads.'); }
    else if (what === 'copy') { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]); note('Copied. Paste it anywhere.'); } catch { note('Copying did not work here. Save it instead.'); } }
    else { try { await navigator.share({ files: [file], title: 'HyperLoot Homestead' }); } catch (err) { if (err.name !== 'AbortError') note('Sharing did not work here. Save it instead.'); } }
  };
  return { show, close };
}
