// Applica subito la grafica scelta, prima che la pagina compaia. Il valore salvato vero è in IndexedDB; questa è una copia.
try { const g = localStorage.getItem('gymtracker_grafica'); if (/^[a-z]+$/.test(g || '')) document.documentElement.dataset.grafica = g; } catch { /* resta l'originale */ }
