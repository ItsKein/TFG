// ia.js
// Lógica del asistente IA: chat con burbujas + llamada a POST /ai/rutina.
// SOLO se carga en ia.html.

const API_URL = 'http://localhost:8000';

document.addEventListener('DOMContentLoaded', () => {
  // Control de acceso
  if (!localStorage.getItem('token')) {
    window.location.href = 'index.html';
    return;
  }

  initLogout();
  initSuggestions();
  initChatForm();
});

function initLogout() {
  const btn = document.getElementById('logoutBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');
    window.location.href = 'index.html';
  });
}

// Cada tarjeta de sugerencia tiene unos data-* con la configuración de rutina.
function initSuggestions() {
  document.querySelectorAll('.suggestion-card').forEach(card => {
    card.addEventListener('click', () => {
      const prompt = card.dataset.prompt || 'Quiero una rutina';
      const payload = {
        goal: card.dataset.goal || 'hipertrofia',
        level: card.dataset.level || 'intermedio',
        days_per_week: parseInt(card.dataset.days || '4', 10),
        equipment: card.dataset.equipment || 'gimnasio',
        notes: prompt
      };
      sendMessage(prompt, payload);
    });
  });
}

// Input del chat: cada mensaje del usuario se envía como "notes" con valores por defecto.
function initChatForm() {
  const form = document.getElementById('chatForm');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('chatInput');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    sendMessage(text, {
      goal: 'hipertrofia',
      level: 'intermedio',
      days_per_week: 4,
      equipment: 'gimnasio',
      notes: text
    });
  });
}

function showChat() {
  const welcome = document.getElementById('chatWelcome');
  const messages = document.getElementById('chatMessages');
  if (welcome) welcome.style.display = 'none';
  if (messages) messages.classList.remove('hidden');
}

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

async function sendMessage(displayText, payload) {
  showChat();
  addBubble(displayText, 'user');
  const loading = addBubble('Generando rutina...', 'ai');
  if (loading) loading.classList.add('loading');

  try {
    const res = await fetch(API_URL + '/ai/rutina', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    let respuesta;
    if (res.ok) {
      const data = await res.json();
      // El endpoint devuelve un string; si viniera como objeto, lo desempaquetamos.
      respuesta = typeof data === 'string'
        ? data
        : (data.rutina || data.result || JSON.stringify(data, null, 2));
    } else {
      // Fallback: si la API falla, mostramos una rutina simulada con el mismo formato.
      respuesta = generarRutinaSimulada(payload);
    }

    if (loading) {
      loading.classList.remove('loading');
      loading.textContent = respuesta;
    }
  } catch {
    if (loading) {
      loading.classList.remove('loading');
      loading.textContent = generarRutinaSimulada(payload);
    }
  }
}

// Rutina de respaldo cuando la API no responde.
// Mantiene el mismo formato que devolvería el backend real.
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

Notas del usuario: ${p.notes || '—'}`;
}