const API_URL = 'http://localhost:8000';

// Al cargar, preparamos los formularios que existan en la pagina
document.addEventListener('DOMContentLoaded', () => {
  initLogin();
  initRegister();
});

// Muestra un mensaje en la caja de error
function showError(boxId, msg) {
  const box = document.getElementById(boxId);
  if (!box) return;
  box.textContent = msg;
  box.classList.add('visible');
}

// Oculta la caja de error
function clearError(boxId) {
  const box = document.getElementById(boxId);
  if (!box) return;
  box.classList.remove('visible');
}

// Login
function initLogin() {
  const form = document.getElementById('loginForm');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError('loginError');
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    if (!email || !password) {
      showError('loginError', 'Por favor, rellena todos los campos.');
      return;
    }
    // El login usa formato urlencoded, no JSON
    const body = new URLSearchParams();
    body.append('username', email);
    body.append('password', password);
    try {
      const res = await fetch(`${API_URL}/auth/login`, { method: 'POST', body });
      if (!res.ok) {
        showError('loginError', 'Credenciales incorrectas.');
        return;
      }
      const data = await res.json();
      // Guardamos el token para las paginas internas
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('userEmail', email);
      window.location.href = 'dashboard.html';
    } catch {
      showError('loginError', 'No se pudo conectar con el servidor.');
    }
  });
}

// Registro
function initRegister() {
  const form = document.getElementById('registerForm');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError('registerError');
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const password2 = document.getElementById('password2').value;
    const terms = document.getElementById('terms').checked;
    // Validaciones
    if (!name || !email || !password || !password2) {
      showError('registerError', 'Por favor, rellena todos los campos.');
      return;
    }
    if (password.length < 6) {
      showError('registerError', 'La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (password !== password2) {
      showError('registerError', 'Las contraseñas no coinciden.');
      return;
    }
    if (!terms) {
      showError('registerError', 'Debes aceptar los términos y condiciones.');
      return;
    }
    try {
      // El registro usa JSON
      const res = await fetch(`${API_URL}/users/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, membership_id: null, class_ids: [] })
      });
      if (!res.ok) {
        const errText = await res.text();
        showError('registerError', `No se pudo registrar: ${errText.slice(0, 200)}`);
        return;
      }
      window.location.href = 'index.html';
    } catch {
      showError('registerError', 'No se pudo conectar con el servidor.');
    }
  });
}