// Confetti Animation Library
// Lightweight confetti implementation for celebrations

(function () {
    'use strict';

    const confetti = {
        maxCount: 150,
        speed: 2,
        frameInterval: 15,
        alpha: 1.0,
        gradient: false,
        particles: [],
        animationTimer: null,
        context: null,
        canvas: null,

        // Initialize canvas
        init() {
            // Create canvas if it doesn't exist
            this.canvas = document.getElementById('confetti-canvas');
            if (!this.canvas) {
                this.canvas = document.createElement('canvas');
                this.canvas.id = 'confetti-canvas';
                this.canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999;';
                document.body.appendChild(this.canvas);
            }

            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
            this.context = this.canvas.getContext('2d');

            // Handle window resize
            window.addEventListener('resize', () => {
                this.canvas.width = window.innerWidth;
                this.canvas.height = window.innerHeight;
            });
        },

        // Create confetti particles
        createParticles(count = this.maxCount) {
            const colors = ['#667eea', '#764ba2', '#f093fb', '#ffd54a', '#ff9800', '#10b981', '#ef4444'];

            for (let i = 0; i < count; i++) {
                this.particles.push({
                    color: colors[Math.floor(Math.random() * colors.length)],
                    x: Math.random() * this.canvas.width,
                    y: Math.random() * this.canvas.height - this.canvas.height,
                    diameter: Math.random() * 10 + 5,
                    tilt: Math.random() * 10 - 10,
                    tiltAngleIncrement: Math.random() * 0.07 + 0.05,
                    tiltAngle: 0
                });
            }
        },

        // Update particle positions
        updateParticles() {
            let remainingFlakes = 0;

            for (let i = 0; i < this.particles.length; i++) {
                const particle = this.particles[i];

                if (particle.y < this.canvas.height) {
                    remainingFlakes++;
                    particle.tiltAngle += particle.tiltAngleIncrement;
                    particle.y += (Math.cos(particle.tiltAngle + particle.tilt) + 1 + particle.diameter / 2) * this.speed;
                    particle.x += Math.sin(particle.tiltAngle);
                }
            }

            return remainingFlakes;
        },

        // Draw particles
        draw() {
            this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);

            for (let i = 0; i < this.particles.length; i++) {
                const particle = this.particles[i];
                this.context.beginPath();
                this.context.lineWidth = particle.diameter;
                this.context.strokeStyle = particle.color;
                this.context.moveTo(particle.x + particle.tilt + particle.diameter / 2, particle.y);
                this.context.lineTo(particle.x + particle.tilt, particle.y + particle.tilt + particle.diameter / 2);
                this.context.stroke();
            }
        },

        // Animation loop
        animate() {
            this.draw();
            const remainingFlakes = this.updateParticles();

            if (remainingFlakes > 0) {
                this.animationTimer = requestAnimationFrame(() => this.animate());
            } else {
                this.stop();
            }
        },

        // Start confetti
        start(count = this.maxCount, duration = 3000) {
            this.init();
            this.particles = [];
            this.createParticles(count);
            this.animate();

            // Auto-stop after duration
            setTimeout(() => this.stop(), duration);
        },

        // Stop confetti
        stop() {
            if (this.animationTimer) {
                cancelAnimationFrame(this.animationTimer);
                this.animationTimer = null;
            }
            this.particles = [];
            if (this.context) {
                this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
            }
        },

        // Quick celebration burst
        celebrate() {
            this.start(100, 2500);
        },

        // Big celebration (for major achievements)
        bigCelebration() {
            this.start(200, 4000);
        }
    };

    // Expose to global scope
    window.confetti = confetti;
})();
