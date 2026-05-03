// ゲーム状態
const gameLogic = {
    currentMole: null,
    currentHole: null,
    moleSpawningTimeout: null,
    gameTimerInterval: null,
    moleVisibleTimeout: null,
    mouseButtonsPressed: {
        left: false,
        right: false
    },
    gameActive: false
};

// ゲームフィールド初期化
function initializeGameField(difficulty) {
    const field = document.getElementById('gameField');
    const dimensions = calculateFieldDimensions(difficulty);
    const settings = difficultySettings[difficulty];

    // フィールドサイズ設定
    field.style.width = dimensions.fieldWidth + 'px';
    field.style.height = dimensions.fieldHeight + 'px';
    field.style.gap = dimensions.gap + 'px';
    field.style.gridTemplateColumns = `repeat(${dimensions.cols}, 1fr)`;
    field.innerHTML = '';

    // 穴の数を難易度に応じて決定
    const holeCount = dimensions.cols * dimensions.rows;

    // 穴を作成
    for (let i = 0; i < holeCount; i++) {
        const hole = document.createElement('div');
        hole.className = 'hole';
        hole.style.width = dimensions.holeSize + 'px';
        hole.style.height = dimensions.holeSize + 'px';
        hole.id = `hole-${i}`;
        field.appendChild(hole);
    }
}

// ゲームロジック初期化
function initializeGameLogic() {
    gameLogic.gameActive = true;
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('contextmenu', preventContextMenu);
}

// マウスイベントハンドラ
function handleMouseDown(event) {
    if (!gameLogic.gameActive || gameState.isPaused) return;

    if (event.button === 0) gameLogic.mouseButtonsPressed.left = true;
    if (event.button === 2) gameLogic.mouseButtonsPressed.right = true;

    // モグラクリック判定
    if (gameLogic.currentMole && gameLogic.currentHole) {
        const rect = gameLogic.currentMole.getBoundingClientRect();
        if (event.clientX >= rect.left && event.clientX <= rect.right &&
            event.clientY >= rect.top && event.clientY <= rect.bottom) {
            handleMoleClick(event);
        }
    }
}

function handleMouseUp(event) {
    if (event.button === 0) gameLogic.mouseButtonsPressed.left = false;
    if (event.button === 2) gameLogic.mouseButtonsPressed.right = false;
}

function preventContextMenu(event) {
    if (gameLogic.gameActive && !gameState.isPaused) {
        event.preventDefault();
    }
}

// モグラの出現
function spawnMole() {
    if (gameState.isPaused || gameState.currentScreen !== 'game' || !gameLogic.gameActive) return;

    const holes = document.querySelectorAll('.hole');
    const randomIndex = Math.floor(Math.random() * holes.length);
    const hole = holes[randomIndex];

    // 既に出現しているモグラを削除
    if (gameLogic.currentMole) {
        removeMole();
    }

    // モグラを作成
    const mole = document.createElement('div');
    mole.className = 'mole appearing';

    // 20%の確率で赤いモグラ
    if (Math.random() < 0.2) {
        mole.classList.add('red-mole');
        mole.dataset.type = 'red';
    } else {
        mole.dataset.type = 'brown';
    }

    const mouth = document.createElement('div');
    mouth.className = 'mole-mouth';
    mole.appendChild(mouth);

    hole.appendChild(mole);
    gameLogic.currentMole = mole;
    gameLogic.currentHole = hole;

    // モグラが一定時間見えたら自動的に消滅
    const settings = difficultySettings[gameState.difficulty];
    gameLogic.moleVisibleTimeout = setTimeout(() => {
        if (gameLogic.currentMole === mole) {
            removeMole();
        }
    }, settings.moleVisibleTime * 1000);
}

// モグラをクリック
function handleMoleClick(event) {
    event.preventDefault();

    if (gameState.isPaused || !gameLogic.currentMole || !gameLogic.gameActive) return;

    // 同時押し判定
    const isLeftClick = event.button === 0;
    const isRightClick = event.button === 2;

    if ((isLeftClick && gameLogic.mouseButtonsPressed.right) ||
        (isRightClick && gameLogic.mouseButtonsPressed.left)) {
        return; // 同時押し時は無効
    }

    const mole = gameLogic.currentMole;
    const moleType = mole.dataset.type;
    let points = 0;
    let isCorrect = false;

    gameState.stats.totalClicks++;

    if (isLeftClick) {
        gameState.stats.leftClicks++;
        if (moleType === 'brown') {
            points = 10;
            isCorrect = true;
            gameState.stats.leftCorrect++;
        } else {
            points = -5;
            gameState.stats.currentCombo = 0;
        }
    } else if (isRightClick) {
        gameState.stats.rightClicks++;
        if (moleType === 'red') {
            points = 40;
            isCorrect = true;
            gameState.stats.rightCorrect++;
        } else {
            points = -5;
            gameState.stats.currentCombo = 0;
        }
    }

    if (isCorrect) {
        gameState.stats.currentCombo++;
        if (gameState.stats.currentCombo > gameState.stats.maxCombo) {
            gameState.stats.maxCombo = gameState.stats.currentCombo;
        }

        // 10コンボボーナス
        if (gameState.stats.currentCombo === 10) {
            points += 50;
            showComboDisplay('Great Combo!!');
            playSound('bonus');
        } else if (gameState.stats.currentCombo >= 5) {
            showComboDisplay('Combo!');
            playSound('success');
        } else {
            if (moleType === 'red') {
                playSound('highscore');
            } else {
                playSound('success');
            }
        }
    } else {
        playSound('penalty');
    }

    gameState.score += points;
    if (gameState.score < 0) gameState.score = 0;

    document.getElementById('currentScore').textContent = gameState.score;
    showScorePopup(event.clientX, event.clientY, points);

    removeMole();
}

// モグラを削除
function removeMole() {
    if (gameLogic.currentMole) {
        clearTimeout(gameLogic.moleVisibleTimeout);
        gameLogic.currentMole.classList.remove('appearing');
        gameLogic.currentMole.classList.add('disappearing');

        setTimeout(() => {
            if (gameLogic.currentMole && gameLogic.currentMole.parentElement) {
                gameLogic.currentMole.remove();
            }
            gameLogic.currentMole = null;
        }, 300);
    }
}

// すべてのモグラを非表示
function hideAllMoles() {
    document.querySelectorAll('.mole').forEach(mole => {
        mole.remove();
    });
    gameLogic.currentMole = null;
    gameLogic.currentHole = null;
    clearTimeout(gameLogic.moleVisibleTimeout);
}

// ゲーム終了時のクリーンアップ
function cleanupGameLogic() {
    gameLogic.gameActive = false;
    hideAllMoles();
    document.removeEventListener('mousedown', handleMouseDown);
    document.removeEventListener('mouseup', handleMouseUp);
    document.removeEventListener('contextmenu', preventContextMenu);
}

// モグラ出現ループ
function startMoleSpawning() {
    if (gameState.isPaused || gameState.currentScreen !== 'game') return;

    const settings = difficultySettings[gameState.difficulty];
    const interval = Math.random() * (settings.maxInterval - settings.minInterval) + settings.minInterval;

    spawnMole();

    gameLogic.moleSpawningTimeout = setTimeout(startMoleSpawning, interval * 1000);
}

function stopMoleSpawning() {
    clearTimeout(gameLogic.moleSpawningTimeout);
    clearTimeout(gameLogic.moleVisibleTimeout);
}

// ゲームタイマー
function startGameTimer() {
    gameState.timeLeft = 30;

    gameLogic.gameTimerInterval = setInterval(() => {
        gameState.timeLeft--;
        document.getElementById('timer').textContent = gameState.timeLeft;

        if (gameState.timeLeft <= 0) {
            stopGameTimer();
            endGame();
        }
    }, 1000);
}

function stopGameTimer() {
    clearInterval(gameLogic.gameTimerInterval);
}

// スコアポップアップ表示
function showScorePopup(x, y, points) {
    const popup = document.createElement('div');
    popup.className = 'score-popup ' + (points >= 0 ? 'positive' : 'negative');
    popup.textContent = (points > 0 ? '+' : '') + points;
    popup.style.left = x + 'px';
    popup.style.top = y + 'px';

    document.getElementById('popupContainer').appendChild(popup);

    setTimeout(() => popup.remove(), 1500);
}

// コンボ表示
function showComboDisplay(text) {
    const display = document.createElement('div');
    display.className = 'combo-display';
    display.textContent = text;

    document.body.appendChild(display);

    setTimeout(() => display.remove(), 1000);

    // 背景フラッシュ
    const gameField = document.getElementById('gameField');
    gameField.style.boxShadow = '0 0 50px rgba(255, 217, 61, 0.8)';
    setTimeout(() => {
        gameField.style.boxShadow = '';
    }, 100);
}

// サウンド再生
function playSound(type) {
    if (!gameState.soundEnabled) return;

    const volume = gameState.volume / 100;

    // Web Audio APIを使用した簡単な音声生成
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const now = audioContext.currentTime;

    switch (type) {
        case 'success': // ポップ音
            {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                osc.connect(gain);
                gain.connect(audioContext.destination);
                osc.frequency.setValueAtTime(800, now);
                osc.frequency.exponentialRampToValueAtTime(400, now + 0.1);
                gain.gain.setValueAtTime(volume * 0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
                osc.start(now);
                osc.stop(now + 0.1);
            }
            break;

        case 'highscore': // ジングル音
            {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                osc.connect(gain);
                gain.connect(audioContext.destination);
                osc.frequency.setValueAtTime(1000, now);
                osc.frequency.setValueAtTime(1200, now + 0.05);
                gain.gain.setValueAtTime(volume * 0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                osc.start(now);
                osc.stop(now + 0.2);
            }
            break;

        case 'penalty': // ビープ音
            {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                osc.connect(gain);
                gain.connect(audioContext.destination);
                osc.frequency.setValueAtTime(300, now);
                gain.gain.setValueAtTime(volume * 0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
                osc.start(now);
                osc.stop(now + 0.15);
            }
            break;

        case 'bonus': // ボーナス音
            {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                osc.connect(gain);
                gain.connect(audioContext.destination);
                osc.frequency.setValueAtTime(1000, now);
                osc.frequency.setValueAtTime(1400, now + 0.1);
                osc.frequency.setValueAtTime(1000, now + 0.2);
                gain.gain.setValueAtTime(volume * 0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
                osc.start(now);
                osc.stop(now + 0.3);
            }
            break;
    }
}

// クリーンアップ
window.addEventListener('beforeunload', () => {
    if (gameLogic.gameActive) {
        cleanupGameLogic();
    }
});
