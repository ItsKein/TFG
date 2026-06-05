const API_URL = 'http://localhost:8000';

// Al cargar, si no hay token volvemos al login
document.addEventListener('DOMContentLoaded', () => {
  if (!localStorage.getItem('token')) { window.location.href = 'index.html'; return; }
  initLogout();
  initSuggestions();
  initChatForm();
});

// Peticion con token. Si caduca (401), vuelve al login
async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { ...(options.headers || {}) };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(API_URL + path, { ...options, headers });
  if (res.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');
    window.location.href = 'index.html';
    throw new Error('Unauthorized');
  }
  return res;
}

// Cerrar sesion
function initLogout() {
  const btn = document.getElementById('logoutBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');
    window.location.href = 'index.html';
  });
}

// Tarjetas de sugerencia: cada una manda una peticion con sus datos
function initSuggestions() {
  document.querySelectorAll('.suggestion-card').forEach(card => {
    card.addEventListener('click', () => {
      const prompt = card.dataset.prompt || 'Quiero una rutina';
      sendMessage(prompt, {
        goal: card.dataset.goal || 'hipertrofia',
        level: card.dataset.level || 'intermedio',
        days_per_week: parseInt(card.dataset.days || '4', 10),
        equipment: card.dataset.equipment || 'gimnasio',
        notes: prompt
      });
    });
  });
}

// Formulario del chat
function initChatForm() {
  const form = document.getElementById('chatForm');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('chatInput');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    sendMessage(text, { goal: 'hipertrofia', level: 'intermedio', days_per_week: 4, equipment: 'gimnasio', notes: text });
  });
}

// Oculta la bienvenida y muestra el chat
function showChat() {
  const welcome = document.getElementById('chatWelcome');
  const messages = document.getElementById('chatMessages');
  if (welcome) welcome.style.display = 'none';
  if (messages) messages.classList.remove('hidden');
}

// Añade una burbuja al chat
function addBubble(text, who) {
  const messages = document.getElementById('chatMessages');
  if (!messages) return null;
  const b = document.createElement('div');
  b.className = 'bubble ' + who;
  b.textContent = text;
  messages.appendChild(b);
  messages.scrollTop = messages.scrollHeight;
  return b;
}

// Envia el mensaje a la API y muestra la respuesta
async function sendMessage(displayText, payload) {
  showChat();
  addBubble(displayText, 'user');
  const loading = addBubble('Generando rutina...', 'ai');
  if (loading) loading.classList.add('loading');
  try {
    const res = await apiFetch('/ai/rutina', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    let respuesta;
    if (res.ok) {
      const data = await res.json();
      respuesta = typeof data === 'string' ? data : (data.rutina || data.result || JSON.stringify(data, null, 2));
    } else {
      // Si la API falla, mostramos una rutina de ejemplo
      respuesta = `⚠️ La API devolvió error ${res.status}. Rutina de ejemplo:\n\n` + generarRutinaSimulada(payload);
    }
    if (loading) { loading.classList.remove('loading'); loading.textContent = respuesta; }
  } catch (err) {
    if (loading) {
      loading.classList.remove('loading');
      loading.textContent = `⚠️ No se pudo contactar con la API (${err.message}). Rutina de ejemplo:\n\n` + generarRutinaSimulada(payload);
    }
  }
}

// Rutina de respaldo si la API no responde
function generarRutinaSimulada(p) {
  return `Rutina de ${p.goal} (${p.level}) — ${p.days_per_week} días/semana
Equipamiento: ${p.equipment}

Día 1 — Empuje (pecho, hombro, tríceps)
- Press banca: 4x8
- Press inclinado con mancuernas: 3x10
- Aperturas en máquina: 3x12
- Press militar: 4x8
- Extensión de tríceps en polea: 3x12

Día 2 — Pierna
- Sentadilla: 4x8
- Prensa: 3x10
- Peso muerto rumano: 3x10
- Zancadas: 3x12 por pierna
- Gemelos de pie: 4x15

Día 3 — Tirón (espalda, bíceps)
- Dominadas: 4 al fallo
- Remo con barra: 4x8
- Jalón al pecho: 3x10
- Curl con barra: 3x12
- Curl martillo: 3x12

Día 4 — Hombro y core
- Press militar: 4x8
- Elevaciones laterales: 4x12
- Pájaros: 3x15
- Plancha: 3x60s
- Crunch en polea: 3x15

Notas: ${p.notes || '—'}`;
}