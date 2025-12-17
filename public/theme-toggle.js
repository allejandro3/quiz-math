// Theme Toggle Script - Modo Oscuro/Claro
// Este script maneja el cambio de tema y persiste la preferencia del usuario

(function () {
    'use strict';

    // Obtener tema guardado o usar 'light' por defecto
    const getStoredTheme = () => localStorage.getItem('theme') || 'light';
    const setStoredTheme = (theme) => localStorage.setItem('theme', theme);

    // Aplicar tema al documento
    const applyTheme = (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        updateThemeIcon(theme);
    };

    // Actualizar icono del botón según el tema
    const updateThemeIcon = (theme) => {
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            const icon = themeToggle.querySelector('.theme-icon');
            if (icon) {
                icon.textContent = theme === 'dark' ? '☀️' : '🌙';
            }
        }
    };

    // Toggle entre temas
    const toggleTheme = () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        applyTheme(newTheme);
        setStoredTheme(newTheme);
    };

    // Inicializar tema al cargar la página
    const initTheme = () => {
        const storedTheme = getStoredTheme();
        applyTheme(storedTheme);

        // Añadir event listener al botón de toggle
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', toggleTheme);
        }
    };

    // Ejecutar cuando el DOM esté listo
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initTheme);
    } else {
        initTheme();
    }

    // Exponer función global para uso externo si es necesario
    window.toggleTheme = toggleTheme;
})();
