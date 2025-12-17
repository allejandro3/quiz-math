document.addEventListener('DOMContentLoaded', () => {
    // Redirigir a la página de inicio de sesión si no hay un jugador logueado
    const storedPlayerId = localStorage.getItem('playerId');
    if (!storedPlayerId) {
        window.location.href = '/login.html';
        return;
    }
    // Elementos del DOM
    const playerNameEl = document.getElementById('player-name');
    const playerPointsEl = document.getElementById('player-points');
    const cityMapEl = document.getElementById('city-map');
    const zonesContainerEl = document.getElementById('zones-container');
    const challengeSectionEl = document.getElementById('challenge-section');
    const zoneNameEl = document.getElementById('zone-name');
    const challengeStatementEl = document.getElementById('challenge-statement');
    const answerInputEl = document.getElementById('answer-input');
    const submitButton = document.getElementById('submit-button');
    const questionNavEl = document.getElementById('question-nav');
    const prevQuestionBtn = document.getElementById('prev-question-btn');
    const nextQuestionBtn = document.getElementById('next-question-btn');
    const feedbackEl = document.getElementById('feedback');
    const backToMapButton = document.getElementById('back-to-map');
    const progressTextEl = document.getElementById('progress-text');
    const progressPercentageEl = document.getElementById('progress-percentage');
    const progressFillEl = document.getElementById('progress-fill');
    const explanationContainerEl = document.getElementById('explanation-container');
    const explanationTextEl = document.getElementById('explanation-text');
    // Achievements will be shown on a separate page; here we only trigger notifications
    let prevUnlockedIds = new Set();

    // Estado del juego
    let currentPlayer = {
        id_jugador: parseInt(localStorage.getItem('playerId'), 10) || 1,
        nombre: localStorage.getItem('playerName') || 'Jugador1',
        puntos_totales: 0
    };
    let currentChallenge = null;
    let currentZone = null;
    let challengeAnswered = false; // Track if current challenge has been answered
    let answeredChallenges = new Set(); // Track all answered challenges for this session
    let allChallengesInZone = []; // All challenges in current zone
    let currentChallengeIndex = 0; // Current challenge index

    // Inicializar el juego
    async function initGame() {
        await loadPlayer();
        await loadAnsweredChallenges();
        await loadZones();
        await loadAchievements();
        showCityMap();
    }

    // Cargar desafíos ya respondidos desde la BD
    async function loadAnsweredChallenges() {
        try {
            const response = await fetch(`/api/desafios-respondidos/${currentPlayer.id_jugador}`);
            if (!response.ok) {
                console.warn('No se pudieron cargar desafíos respondidos (esto es normal en primera ejecución)');
                answeredChallenges = new Set();
                return;
            }
            const answered = await response.json();
            if (Array.isArray(answered)) {
                answeredChallenges = new Set(answered.map(a => a.id_desafio));
            } else {
                answeredChallenges = new Set();
            }
        } catch (error) {
            console.warn('Error al cargar desafíos respondidos:', error);
            answeredChallenges = new Set();
        }
    }

    // Cargar información del jugador
    async function loadPlayer() {
        try {
            const response = await fetch(`/api/jugador/${currentPlayer.id_jugador}`);
            currentPlayer = await response.json();
            updatePlayerInfo();
        } catch (error) {
            console.error('Error al cargar jugador:', error);
        }
    }

    // Actualizar información del jugador en la UI
    function updatePlayerInfo() {
        playerNameEl.textContent = currentPlayer.nombre;
        playerPointsEl.textContent = `${currentPlayer.puntos_totales} puntos`;
    }

    // Cargar y mostrar zonas disponibles
    async function loadZones() {
        const loadingEl = document.getElementById('loading-zones');
        try {
            // Mostrar spinner
            if (loadingEl) loadingEl.classList.remove('hidden');
            zonesContainerEl.innerHTML = '';

            const response = await fetch('/api/zonas');
            const zones = await response.json();

            zones.forEach(zone => {
                const zoneCard = document.createElement('div');
                zoneCard.className = `zone-card ${zone.requisito_puntos > currentPlayer.puntos_totales ? 'locked' : ''}`;
                zoneCard.innerHTML = `
                    <h3>${zone.nombre}</h3>
                    <p>${zone.descripcion}</p>
                    ${zone.requisito_puntos > currentPlayer.puntos_totales ?
                        `<p class="requisito">Requiere ${zone.requisito_puntos} puntos</p>` :
                        '<p class="disponible">Disponible</p>'}
                `;

                if (zone.requisito_puntos <= currentPlayer.puntos_totales) {
                    zoneCard.addEventListener('click', () => loadZone(zone));
                }

                zonesContainerEl.appendChild(zoneCard);
            });
        } catch (error) {
            console.error('Error al cargar zonas:', error);
        } finally {
            // Ocultar spinner
            if (loadingEl) loadingEl.classList.add('hidden');
        }
    }

    // Cargar zona específica y su primer desafío
    async function loadZone(zone) {
        currentZone = zone;
        try {
            const response = await fetch(`/api/desafios/${zone.id_zona}`);
            const desafios = await response.json();
            if (desafios.length > 0) {
                allChallengesInZone = desafios;
                currentChallengeIndex = 0;
                currentChallenge = desafios[0];
                showChallenge();
            }
        } catch (error) {
            console.error('Error al cargar desafíos:', error);
        }
    }

    // Mostrar desafío actual
    function showChallenge() {
        cityMapEl.classList.add('hidden');
        challengeSectionEl.classList.remove('hidden');
        zoneNameEl.textContent = currentZone.nombre;
        challengeStatementEl.textContent = currentChallenge.enunciado;
        answerInputEl.value = '';
        feedbackEl.textContent = '';
        feedbackEl.className = '';

        // Mostrar navegación y actualizar estado de los botones
        questionNavEl.classList.remove('hidden');
        updateNavigationButtons();

        // Resetear el botón de envío para nueva pregunta
        explanationContainerEl.classList.add('hidden');
        explanationTextEl.textContent = '';

        // Actualizar barra de progreso
        updateProgressBar();

        // Verificar si ya se respondió este desafío
        if (answeredChallenges.has(currentChallenge.id_desafio)) {
            challengeAnswered = true;
            answerInputEl.disabled = true;
            submitButton.disabled = true;
            feedbackEl.textContent = 'Ya has respondido esta pregunta. ¡Vuelve al mapa para continuar!';
            feedbackEl.className = 'correct';
        } else {
            challengeAnswered = false;
            answerInputEl.disabled = false;
            submitButton.disabled = false;
        }
    }

    // Verificar respuesta
    async function checkAnswer() {
        if (!currentChallenge || challengeAnswered) return;

        const respuesta = answerInputEl.value.trim();
        try {
            const response = await fetch('/api/verificar-respuesta', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id_jugador: currentPlayer.id_jugador,
                    id_desafio: currentChallenge.id_desafio,
                    respuesta
                })
            });

            const result = await response.json();

            if (result.correcto) {
                // Solo deshabilitar si la respuesta es CORRECTA
                challengeAnswered = true;
                answeredChallenges.add(currentChallenge.id_desafio);
                answerInputEl.disabled = true;
                submitButton.disabled = true;

                feedbackEl.textContent = `¡Correcto! +${result.puntos} puntos`;
                feedbackEl.className = 'correct';
                currentPlayer.puntos_totales += result.puntos;
                updatePlayerInfo();
                updateProgressBar();
                await loadAchievements();

                // Mostrar botones de navegación
                updateNavigationButtons();
            } else {
                // Si es incorrecto, permitir que siga intentando
                feedbackEl.textContent = 'Incorrecto. ¡Inténtalo de nuevo!';
                feedbackEl.className = 'incorrect';
                answerInputEl.value = ''; // Limpiar input para que pueda escribir de nuevo
            }

            // Mostrar explicación siempre (tanto si acierta como si falla)
            if (result.explicacion) {
                explanationTextEl.textContent = result.explicacion;
                explanationContainerEl.classList.remove('hidden');
            }
        } catch (error) {
            console.error('Error al verificar respuesta:', error);
        }
    }

    // Actualizar botones de navegación
    function updateNavigationButtons() {
        // Botón anterior - siempre habilitado si hay pregunta anterior
        if (currentChallengeIndex > 0) {
            prevQuestionBtn.disabled = false;
        } else {
            prevQuestionBtn.disabled = true;
        }

        // Botón siguiente - solo habilitado si la pregunta actual fue respondida
        const currentAnswered = answeredChallenges.has(currentChallenge.id_desafio);

        // Siempre mantener el mismo texto
        nextQuestionBtn.textContent = 'Siguiente Pregunta →';

        // Deshabilitar si: no ha respondido O si es la última pregunta
        if (currentChallengeIndex >= allChallengesInZone.length - 1) {
            nextQuestionBtn.disabled = true; // Última pregunta, siempre deshabilitado
        } else {
            nextQuestionBtn.disabled = !currentAnswered; // Solo habilitado si respondió
        }
    }

    // Cargar pregunta anterior
    function loadPreviousQuestion() {
        if (currentChallengeIndex > 0) {
            currentChallengeIndex--;
            currentChallenge = allChallengesInZone[currentChallengeIndex];
            showChallenge();
        }
    }

    // Cargar siguiente pregunta
    function loadNextQuestion() {
        if (currentChallengeIndex < allChallengesInZone.length - 1) {
            currentChallengeIndex++;
            currentChallenge = allChallengesInZone[currentChallengeIndex];
            showChallenge();
        }
        // Si es la última pregunta, no hacer nada (botón está deshabilitado)
    }

    // Actualizar barra de progreso
    function updateProgressBar() {
        if (allChallengesInZone.length === 0) return;

        // Contar cuántos desafíos de esta zona han sido respondidos
        const answeredInZone = allChallengesInZone.filter(d => answeredChallenges.has(d.id_desafio)).length;
        const totalChallenges = allChallengesInZone.length;
        const percentage = Math.round((answeredInZone / totalChallenges) * 100);

        // Actualizar UI
        progressTextEl.textContent = `Pregunta ${answeredInZone} de ${totalChallenges}`;
        progressPercentageEl.textContent = `${percentage}%`;
        progressFillEl.style.width = `${percentage}%`;

        // ¡Confeti al completar la zona!
        if (percentage === 100) {
            setTimeout(() => {
                if (window.confetti) window.confetti.bigCelebration();
            }, 800);
        }
    }

    // Cargar y mostrar logros
    // Cargar todos los logros y detectar nuevos desbloqueos para mostrar popup
    async function loadAchievements() {
        try {
            const response = await fetch(`/api/logros-todos/${currentPlayer.id_jugador}`);
            const logros = await response.json();

            // Obtener ids desbloqueados
            const unlocked = new Set(logros.filter(l => l.desbloqueado).map(l => l.id_logro));

            // Si es la primera vez que cargamos logros en esta sesión, no mostramos popups
            if (prevUnlockedIds.size === 0) {
                prevUnlockedIds = unlocked;
                return;
            }

            // Detectar nuevos desbloqueos
            for (const l of logros) {
                if (l.desbloqueado && !prevUnlockedIds.has(l.id_logro)) {
                    // Nuevo logro: mostrar popup
                    showAchievementPopup(l);

                    // Lanzar confeti para logros importantes (primeros logros o de alto valor)
                    if (l.puntos_requeridos >= 100 || prevUnlockedIds.size === 0) {
                        setTimeout(() => {
                            if (window.confetti) window.confetti.celebrate();
                        }, 500);
                    }
                }
            }

            // Actualizar prevUnlockedIds al final
            prevUnlockedIds = unlocked;
        } catch (error) {
            console.error('Error al cargar logros:', error);
        }
    }

    // Mostrar notificación estilo PlayStation cuando se desbloquea un logro
    function showAchievementPopup(logro) {
        try {
            const popup = document.createElement('div');
            popup.className = 'ps-popup';
            popup.innerHTML = `
                <div class="ps-popup-icon">🏆</div>
                <div class="ps-popup-body">
                    <div class="ps-popup-title">Logro desbloqueado</div>
                    <div class="ps-popup-name">${logro.nombre}</div>
                    <div class="ps-popup-desc">${logro.descripcion}</div>
                </div>
            `;
            document.body.appendChild(popup);

            // Forzar reflow para animar
            void popup.offsetWidth;
            popup.classList.add('visible');

            // Ocultar tras 4.5s (estilo PlayStation breve)
            setTimeout(() => {
                popup.classList.remove('visible');
                // Remover tras transición
                setTimeout(() => popup.remove(), 500);
            }, 4500);
        } catch (e) {
            console.error('Error mostrando popup de logro:', e);
        }
    }

    // Mostrar mapa de la ciudad
    function showCityMap() {
        challengeSectionEl.classList.add('hidden');
        cityMapEl.classList.remove('hidden');
        // Limpiar feedback cuando vuelves al mapa
        feedbackEl.textContent = '';
        feedbackEl.className = '';
    }

    // Event Listeners
    submitButton.addEventListener('click', checkAnswer);
    answerInputEl.addEventListener('keyup', (event) => {
        if (event.key === 'Enter') {
            checkAnswer();
        }
    });

    backToMapButton.addEventListener('click', showCityMap);

    // Navigation buttons
    prevQuestionBtn.addEventListener('click', loadPreviousQuestion);
    nextQuestionBtn.addEventListener('click', loadNextQuestion);

    // Logout
    const logoutButton = document.getElementById('logout-button');
    if (logoutButton) {
        logoutButton.addEventListener('click', () => {
            localStorage.removeItem('playerId');
            localStorage.removeItem('playerName');
            window.location.href = '/login.html';
        });
    }

    // Iniciar el juego
    initGame();
});