// UI管理ファイル
// 現在のUI操作はmain.jsとgame.jsに統合されているため、
// このファイルは将来の拡張用として確保

// UI更新ユーティリティ
const UIUtils = {
    updateScore: (score) => {
        document.getElementById('currentScore').textContent = score;
    },

    updateTimer: (seconds) => {
        document.getElementById('timer').textContent = seconds;
    },

    setFieldSize: (width, height) => {
        const field = document.getElementById('gameField');
        if (field) {
            field.style.width = width + 'px';
            field.style.height = height + 'px';
        }
    },

    disableButton: (buttonId) => {
        const btn = document.getElementById(buttonId);
        if (btn) btn.disabled = true;
    },

    enableButton: (buttonId) => {
        const btn = document.getElementById(buttonId);
        if (btn) btn.disabled = false;
    },

    showNotification: (message, duration = 2000) => {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 15px 30px;
            border-radius: 5px;
            z-index: 999;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => notification.remove(), duration);
    }
};
