import { conferma } from './ui.js';

// Foglio di condivisione di iOS; dove non esiste, scarica il file. Restituisce false se l'utente annulla.
export async function condividi(blob, nome) {
  const f = new File([blob], nome, { type: blob.type });
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { 
      if (e.name === 'AbortError') return false;
      // iOS accetta la condivisione solo subito dopo un tocco: se è passato troppo tempo, se ne chiede un altro.
      if (e.name === 'NotAllowedError') {
        if (!(await conferma('File pronto', nome, 'Condividi'))) return false;
        try { await navigator.share({ files: [f] }); return true; } catch (e2) { if (e2.name === 'AbortError') return false; }
      }
    }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
  return true;
}
