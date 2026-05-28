// auth.js
// Lógica de login y registro. SOLO se carga en index.html y register.html.
// Cada inicializador comprueba si su formulario existe antes de actuar
// (defensivo: si algún día se cargara en otra página, no rompería nada).

const API_URL = 'http://localhost:8000';

document.addEventListener('DOMContentLoaded', () => {
  initLogin();
  initRegister();
});

// === Helpers de error visual (sustituyen al alert) ===
function showError(boxId, msg) {
  const box = document.getElementById(boxId);
  if (!box) return;
  box.textContent = msg;
  box.classList.add('visible');
}
function clearError(boxId) {
  const box = document.getElementById(boxId);
  if (!box) return;
  box.classList.remove('visible');
}

// === LOGIN ===
function initLogin() {
  const form = document.getElementById('loginForm');
  if (!form) return; // No estamos en index.html → salimos limpio.

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError('loginError');

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
      showError('loginError', 'Por favor, rellena todos los campos.');
      return;
    }

    // FastAPI OAuth2 password flow → x-www-form-urlencoded.
    // URLSearchParams pone el Content-Type correcto SOLO,
    // así evitamos cabeceras manuales que disparen preflight CORS.
    const body = new URLSearchParams();
    body.append('username', email);
    body.append('password', password);

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        body: body
      });

      if (!res.ok) {
        showError('loginError', 'Credenciales incorrectas.');
        return;
      }

      const data = await res.json();
      // Guardamos el token para controlar el acceso a páginas internas,
      // aunque los endpoints no requieran Authorization (candados abiertos).
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('userEmail', email);
      window.location.href = 'dashboard.html';
    } catch (err) {
      showError('loginError', 'No se pudo conectar con el servidor. ¿Está la API encendida en localhost:8000?');
    }
  });
}

// === REGISTRO ===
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

    // Validaciones secuenciales (la primera que falla se muestra)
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
      // POST /users/ espera JSON. Sí necesitamos Content-Type aquí.
      const res = await fetch(`${API_URL}/users/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          password,
          membership_id: null,
          class_ids: []
        })
      });

      if (!res.ok) {
        const errText = await res.text();
        showError('registerError', `No se pudo registrar: ${errText.slice(0, 200)}`);
        return;
      }

      // Registro OK → al login.
      window.location.href = 'index.html';
    } catch (err) {
      showError('registerError', 'No se pudo conectar con el servidor.');
    }
  });
}