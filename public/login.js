document.addEventListener('DOMContentLoaded', () => {
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const loginMessage = document.getElementById('login-message');
  const regMessage = document.getElementById('reg-message');

  // Tab switching logic
  tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    loginForm.classList.add('active');
    registerForm.classList.remove('active');
  });

  tabRegister.addEventListener('click', () => {
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    registerForm.classList.add('active');
    loginForm.classList.remove('active');
  });

  // Check for tab parameter in URL
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('tab') === 'register') {
    tabRegister.click();
  }

  // Login Form Submission
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginMessage.textContent = '';
    loginMessage.classList.remove('show');
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        loginMessage.textContent = data.error || 'Error al iniciar sesión';
        loginMessage.classList.add('show');
        return;
      }
      // Guardar en localStorage y redirigir al juego
      localStorage.setItem('playerId', data.id_jugador);
      localStorage.setItem('playerName', data.nombre);
      window.location.href = '/game';
    } catch (err) {
      loginMessage.textContent = 'Error de red';
      loginMessage.classList.add('show');
    }
  });

  // Register Form Submission
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    regMessage.textContent = '';
    regMessage.classList.remove('show');
    const nombre = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        regMessage.textContent = data.error || 'Error al registrarse';
        regMessage.classList.add('show');
        return;
      }

      // Mostrar mensaje de éxito con estilo diferente
      regMessage.style.cssText = 'background: linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%) !important; border-color: #10b981 !important; color: #047857 !important;';
      regMessage.textContent = '✓ ¡Registro exitoso! Ahora puedes iniciar sesión.';
      regMessage.classList.add('show');

      // Limpiar el formulario
      registerForm.reset();

      // Cambiar a la pestaña de login después de 2 segundos
      setTimeout(() => {
        tabLogin.click();
      }, 2000);
    } catch (err) {
      regMessage.textContent = 'Error de red';
      regMessage.classList.add('show');
    }
  });
});