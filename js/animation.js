// アニメーション管理ファイル
// CSS Animationで実装しているため、ここでは複雑なアニメーション対応用

// requestAnimationFrameを使用したアニメーション管理
const AnimationManager = {
    activeAnimations: [],

    addAnimation: function(element, duration, update, easing = 'linear') {
        const startTime = Date.now();
        const animationId = Math.random();

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            const easedProgress = this.easeFunction(easing, progress);
            update(easedProgress);

            if (progress < 1) {
                this.activeAnimations.push(requestAnimationFrame(animate));
            } else {
                const index = this.activeAnimations.findIndex(id => id === animationId);
                if (index !== -1) {
                    this.activeAnimations.splice(index, 1);
                }
            }
        };

        animate();
        return animationId;
    },

    easeFunction: function(type, progress) {
        switch (type) {
            case 'easeOut':
                return 1 - Math.pow(1 - progress, 3);
            case 'easeIn':
                return progress * progress * progress;
            case 'easeInOut':
                return progress < 0.5
                    ? 4 * progress * progress * progress
                    : 1 - Math.pow(-2 * progress + 2, 3) / 2;
            default:
                return progress;
        }
    },

    cancelAll: function() {
        this.activeAnimations.forEach(id => cancelAnimationFrame(id));
        this.activeAnimations = [];
    }
};

// パーティクルエフェクト（将来実装用）
const ParticleEffect = {
    createParticles: function(x, y, count = 8, colors = ['#FFD93D', '#FF6B6B', '#4ECDC4']) {
        for (let i = 0; i < count; i++) {
            const particle = document.createElement('div');
            particle.style.cssText = `
                position: fixed;
                left: ${x}px;
                top: ${y}px;
                width: 8px;
                height: 8px;
                background: ${colors[Math.floor(Math.random() * colors.length)]};
                border-radius: 50%;
                pointer-events: none;
                z-index: 160;
            `;

            const angle = (i / count) * Math.PI * 2;
            const velocity = {
                x: Math.cos(angle) * (Math.random() * 200 + 100),
                y: Math.sin(angle) * (Math.random() * 200 + 100)
            };

            document.body.appendChild(particle);

            const startTime = Date.now();
            const duration = 800;

            const animate = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1);

                const x = parseFloat(particle.style.left) + velocity.x * 0.016;
                const y = parseFloat(particle.style.top) + velocity.y * 0.016 + 9.8 * (elapsed * elapsed) / 2000000;

                particle.style.left = x + 'px';
                particle.style.top = y + 'px';
                particle.style.opacity = 1 - progress;

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    particle.remove();
                }
            };

            requestAnimationFrame(animate);
        }
    }
};
