document.addEventListener('DOMContentLoaded', async () => {
    // Verificar autenticación
    const storedPlayerId = localStorage.getItem('playerId');
    if (!storedPlayerId) {
        window.location.href = '/login.html';
        return;
    }

    const playerId = parseInt(storedPlayerId, 10);

    // Elementos del DOM
    const playerNameEl = document.getElementById('player-name');
    const profileNameEl = document.getElementById('profile-name');
    const profileEmailEl = document.getElementById('profile-email');
    const profileDateEl = document.getElementById('profile-date');
    const profileLevelEl = document.getElementById('profile-level');

    const statPointsEl = document.getElementById('stat-points');
    const statCorrectEl = document.getElementById('stat-correct');
    const statIncorrectEl = document.getElementById('stat-incorrect');
    const statAccuracyEl = document.getElementById('stat-accuracy');
    const statAchievementsEl = document.getElementById('stat-achievements');
    const statRankEl = document.getElementById('stat-rank');

    const passwordForm = document.getElementById('change-password-form');
    const passwordFeedback = document.getElementById('password-feedback');

    // Logout
    const logoutButton = document.getElementById('logout-button');
    if (logoutButton) {
        logoutButton.addEventListener('click', () => {
            localStorage.removeItem('playerId');
            localStorage.removeItem('playerName');
            window.location.href = '/login.html';
        });
    }

    // Cargar información del jugador
    async function loadPlayerInfo() {
        try {
            const response = await fetch(`/api/jugador/${playerId}`);
            const player = await response.json();

            playerNameEl.textContent = player.nombre;
            profileNameEl.textContent = player.nombre;
            profileEmailEl.textContent = player.email || 'No disponible';
            profileDateEl.textContent = new Date(player.fecha_registro).toLocaleDateString('es-ES');
            profileLevelEl.textContent = `Nivel ${player.nivel_actual}`;
            statPointsEl.textContent = player.puntos_totales;
        } catch (error) {
            console.error('Error al cargar información del jugador:', error);
        }
    }

    // Cargar estadísticas
    async function loadStatistics() {
        try {
            const response = await fetch(`/api/estadisticas/${playerId}`);
            const stats = await response.json();

            statCorrectEl.textContent = stats.respuestas_correctas || 0;
            statIncorrectEl.textContent = stats.respuestas_incorrectas || 0;

            const total = (stats.respuestas_correctas || 0) + (stats.respuestas_incorrectas || 0);
            const accuracy = total > 0 ? Math.round((stats.respuestas_correctas / total) * 100) : 0;
            statAccuracyEl.textContent = `${accuracy}%`;

            statAchievementsEl.textContent = stats.logros_desbloqueados || 0;
            statRankEl.textContent = stats.posicion ? `#${stats.posicion}` : '-';
        } catch (error) {
            console.error('Error al cargar estadísticas:', error);
        }
    }

    // Manejar cambio de contraseña
    passwordForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const currentPassword = document.getElementById('current-password').value;
        const newPassword = document.getElementById('new-password').value;
        const confirmPassword = document.getElementById('confirm-password').value;

        // Validar que las contraseñas coincidan
        if (newPassword !== confirmPassword) {
            showPasswordFeedback('Las contraseñas no coinciden', 'error');
            return;
        }

        // Validar longitud mínima
        if (newPassword.length < 6) {
            showPasswordFeedback('La contraseña debe tener al menos 6 caracteres', 'error');
            return;
        }

        try {
            const response = await fetch('/api/cambiar-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id_jugador: playerId,
                    password_actual: currentPassword,
                    password_nueva: newPassword
                })
            });

            const result = await response.json();

            if (response.ok) {
                showPasswordFeedback('Contraseña cambiada exitosamente', 'success');
                passwordForm.reset();
            } else {
                showPasswordFeedback(result.error || 'Error al cambiar contraseña', 'error');
            }
        } catch (error) {
            console.error('Error al cambiar contraseña:', error);
            showPasswordFeedback('Error de conexión', 'error');
        }
    });

    function showPasswordFeedback(message, type) {
        passwordFeedback.textContent = message;
        passwordFeedback.className = type === 'success' ? 'correct' : 'incorrect';
        passwordFeedback.classList.remove('hidden');

        setTimeout(() => {
            passwordFeedback.classList.add('hidden');
        }, 5000);
    }

    // Cargar datos
    await loadPlayerInfo();
    await loadStatistics();
});
