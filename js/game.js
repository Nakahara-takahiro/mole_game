// ゲーム状態
const gameLogic = {
    activeMoles: [], // { mole, hole, visibleTimeout }
    moleSpawningTimeout: null,
    gameTimerInterval: null,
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
    gameLogic.activeMoles = [];
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('contextmenu', preventContextMenu);
}

// マウスイベントハンドラ
function handleMouseDown(event) {
    if (!gameLogic.gameActive || gameState.isPaused) return;

    if (event.button === 0) gameLogic.mouseButtonsPressed.left = true;
    if (event.button === 2) gameLogic.mouseButtonsPressed.right = true;

    // クリック位置に一致するモグラを探す
    let hitMole = false;
    for (const entry of gameLogic.activeMoles) {
        const rect = entry.mole.getBoundingClientRect();
        if (event.clientX >= rect.left && event.clientX <= rect.right &&
            event.clientY >= rect.top && event.clientY <= rect.bottom) {
            handleMoleClick(event, entry);
            hitMole = true;
            break;
        }
    }

    // 空振りペナルティ（ゲームフィールド内のクリックのみ対象）
    const gameField = document.getElementById('gameField');
    const fieldRect = gameField.getBoundingClientRect();
    const insideField = event.clientX >= fieldRect.left && event.clientX <= fieldRect.right &&
                        event.clientY >= fieldRect.top && event.clientY <= fieldRect.bottom;
    if (!hitMole && insideField) {
        gameState.stats.totalClicks++;
        if (event.button === 0) gameState.stats.leftClicks++;
        if (event.button === 2) gameState.stats.rightClicks++;
        gameState.stats.currentCombo = 0;
        const points = -5;
        gameState.score = Math.max(0, gameState.score + points);
        document.getElementById('currentScore').textContent = gameState.score;
        showScorePopup(event.clientX, event.clientY, points);
        playSound('penalty');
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

// モグラを1匹出現させる（穴はランダム選択、既存モグラがいない穴から選ぶ）
function spawnOneMole() {
    if (gameState.isPaused || gameState.currentScreen !== 'game' || !gameLogic.gameActive) return;

    const holes = Array.from(document.querySelectorAll('.hole'));
    const occupiedHoles = new Set(gameLogic.activeMoles.map(e => e.hole));
    const freeHoles = holes.filter(h => !occupiedHoles.has(h));
    if (freeHoles.length === 0) return;

    const hole = freeHoles[Math.floor(Math.random() * freeHoles.length)];

    const mole = document.createElement('div');
    mole.className = 'mole appearing';

    // 20%の確率で特別色モグラ
    if (Math.random() < 0.2) {
        mole.classList.add('red-mole');
        mole.dataset.type = 'red';
        const glasses = document.createElement('div');
        glasses.className = 'mole-glasses';
        mole.appendChild(glasses);
    } else {
        mole.dataset.type = 'brown';
    }

    const mouth = document.createElement('div');
    mouth.className = 'mole-mouth';
    mole.appendChild(mouth);

    hole.appendChild(mole);

    const settings = difficultySettings[gameState.difficulty];
    const entry = { mole, hole, visibleTimeout: null };

    entry.visibleTimeout = setTimeout(() => {
        removeMoleEntry(entry);
    }, settings.moleVisibleTime * 1000);

    gameLogic.activeMoles.push(entry);
}

// モグラをクリック
function handleMoleClick(event, entry) {
    event.preventDefault();

    if (gameState.isPaused || !gameLogic.gameActive) return;

    // 同時押し判定
    const isLeftClick = event.button === 0;
    const isRightClick = event.button === 2;

    if ((isLeftClick && gameLogic.mouseButtonsPressed.right) ||
        (isRightClick && gameLogic.mouseButtonsPressed.left)) {
        return;
    }

    const moleType = entry.mole.dataset.type;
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
            points = -10;
            gameState.stats.currentCombo = 0;
        }
    } else if (isRightClick) {
        gameState.stats.rightClicks++;
        if (moleType === 'red') {
            points = 40;
            isCorrect = true;
            gameState.stats.rightCorrect++;
            showExplosion(event.clientX, event.clientY);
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
            if (moleType === 'red') playSound('explosion');
            playSound('bonus');
        } else if (gameState.stats.currentCombo >= 5) {
            showComboDisplay('Combo!');
            if (moleType === 'red') {
                playSound('explosion');
            } else {
                playSound('success');
            }
        } else {
            if (moleType === 'red') {
                playSound('explosion');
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

    removeMoleEntry(entry);
}

// 特定のモグラエントリを削除
function removeMoleEntry(entry) {
    clearTimeout(entry.visibleTimeout);
    entry.mole.classList.remove('appearing');
    entry.mole.classList.add('disappearing');

    setTimeout(() => {
        if (entry.mole.parentElement) {
            entry.mole.remove();
        }
    }, 300);

    const idx = gameLogic.activeMoles.indexOf(entry);
    if (idx !== -1) gameLogic.activeMoles.splice(idx, 1);
}

// すべてのモグラを非表示
function hideAllMoles() {
    for (const entry of gameLogic.activeMoles) {
        clearTimeout(entry.visibleTimeout);
        if (entry.mole.parentElement) entry.mole.remove();
    }
    gameLogic.activeMoles = [];
    document.querySelectorAll('.mole').forEach(mole => mole.remove());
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

    const elapsed = 30 - gameState.timeLeft;
    let spawnCount = 1;
    if (elapsed >= 25) {
        spawnCount = 3;
    } else if (elapsed >= 15) {
        spawnCount = 2;
    }

    for (let i = 0; i < spawnCount; i++) {
        spawnOneMole();
    }

    const settings = difficultySettings[gameState.difficulty];
    const interval = Math.random() * (settings.maxInterval - settings.minInterval) + settings.minInterval;
    gameLogic.moleSpawningTimeout = setTimeout(startMoleSpawning, interval * 1000);
}

function stopMoleSpawning() {
    clearTimeout(gameLogic.moleSpawningTimeout);
}

// ゲームタイマー
function startGameTimer() {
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

// 爆発エフェクト表示
function showExplosion(x, y) {
    const explosion = document.createElement('div');
    explosion.className = 'explosion';
    explosion.style.left = x + 'px';
    explosion.style.top = y + 'px';
    document.getElementById('popupContainer').appendChild(explosion);

    // パーティクル生成
    for (let i = 0; i < 16; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        const angle = (Math.PI * 2 / 16) * i;
        const velocity = 200 + Math.random() * 150;
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity;
        particle.style.setProperty('--tx', `${tx}px`);
        particle.style.setProperty('--ty', `${ty}px`);
        explosion.appendChild(particle);
    }

    setTimeout(() => explosion.remove(), 1000);

    // フラッシュオーバーレイ
    const flash = document.createElement('div');
    flash.className = 'flash-overlay flash-active';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 300);
}

// コンボ表示
function showComboDisplay(text) {
    const display = document.createElement('div');
    display.className = 'combo-display';
    display.textContent = text;

    document.body.appendChild(display);

    setTimeout(() => display.remove(), 1000);

    // 画面シェイク
    const screen = document.getElementById('gameScreen');
    screen.classList.remove('combo-shake');
    void screen.offsetWidth; // reflow
    screen.classList.add('combo-shake');
    setTimeout(() => screen.classList.remove('combo-shake'), 400);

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

        case 'explosion': // 爆発音（ドーン）
            {
                const bufferSize = audioContext.sampleRate * 1.5;
                const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) {
                    data[i] = Math.random() * 2 - 1;
                }
                
                const noise = audioContext.createBufferSource();
                noise.buffer = buffer;
                
                const filter = audioContext.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(800, now);
                filter.frequency.exponentialRampToValueAtTime(50, now + 1);
                
                const gain = audioContext.createGain();
                gain.gain.setValueAtTime(volume * 1.0, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
                
                noise.connect(filter);
                filter.connect(gain);
                gain.connect(audioContext.destination);
                
                noise.start(now);
                noise.stop(now + 1.5);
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
