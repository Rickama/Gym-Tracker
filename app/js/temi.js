// Grafiche dell'app: i colori sono in app/css/temi.css, gli sfondi in app/grafica/.
export const GRAFICHE = [['elettrica', 'Elettrica'], ['laguna', 'Laguna'], ['tramonto', 'Tramonto'], ['onda', 'Onda'], ['fiamma', 'Fiamma'], ['porcellana', 'Porcellana'], ['magma', 'Magma']];
export function applica(nome) {
  const r = document.documentElement, g = GRAFICHE.some(([k]) => k === nome) ? nome : 'elettrica', s = getComputedStyle(r);
  r.dataset.grafica = g;
  document.querySelector('meta[name=theme-color]').content = s.getPropertyValue('--sfondo').trim();
  document.querySelector('meta[name=color-scheme]').content = s.colorScheme;
  try { localStorage.setItem('gymtracker_grafica', g); } catch { /* la scelta resta in IndexedDB */ }
}
