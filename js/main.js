// グローバル状態管理
const gameState = {
    currentScreen: 'tutorial', // tutorial, difficulty, game, result, options
    difficulty: null,
    score: 0,
    highScore: 0,
    timeLeft: 30,
    isPaused: false,
    tutorialCompleted: false,
    soundEnabled: true,
    volume: 100,
    stats: {
        totalClicks: 0,
        correctClicks: 0,
        leftClicks: 0,
        leftCorrect: 0,
        rightClicks: 0,
        rightCorrect: 0,
        currentCombo: 0,
        maxCombo: 0
    }
};

// 難易度設定（サイズはレスポンシブで動的計算）
const difficultySettings = {
    easy: {
        gridCols: 3,
        gridRows: 3,
        gap: 40,
        moleVisibleTime: 4.0,
        minInterval: 2.0,
        maxInterval: 3.5
    },
    normal: {
        gridCols: 4,
        gridRows: 3,
        gap: 30,
        moleVisibleTime: 2.4,
        minInterval: 1.0,
        maxInterval: 2.5
    },
    hard: {
        gridCols: 5,
        gridRows: 3,
        gap: 20,
        moleVisibleTime: 1.4,
        minInterval: 0.5,
        maxInterval: 1.5
    }
};

// フィールドサイズを動的に計算
function calculateFieldDimensions(difficulty) {
    const header = document.querySelector('.game-header');
    const headerHeight = header ? header.offsetHeight : 100;
    const padding = 40;

    const availableWidth = window.innerWidth - padding;
    const availableHeight = window.innerHeight - headerHeight - padding;

    const settings = difficultySettings[difficulty];
    const cols = settings.gridCols;
    const rows = settings.gridRows;
    const gap = settings.gap;

    // 穴のサイズを計算（幅と高さの小さい方を基準）
    const maxHoleSizeByWidth = Math.floor((availableWidth - gap * (cols - 1)) / cols);
    const maxHoleSizeByHeight = Math.floor((availableHeight - gap * (rows - 1)) / rows);
    const holeSize = Math.min(maxHoleSizeByWidth, maxHoleSizeByHeight);

    // フィールドサイズを計算
    const fieldWidth = holeSize * cols + gap * (cols - 1);
    const fieldHeight = holeSize * rows + gap * (rows - 1);

    return { fieldWidth, fieldHeight, holeSize, gap, cols, rows };
}

// デバイス判定
function checkMobileDevice() {
    const userAgent = navigator.userAgent || navigator.vendor || window.opera;
    const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
    return mobileRegex.test(userAgent.toLowerCase());
}

// LocalStorage管理
function loadGameData() {
    gameState.highScore = parseInt(localStorage.getItem('moleGame_highScore')) || 0;
    gameState.tutorialCompleted = localStorage.getItem('moleGame_tutorialCompleted') === 'true';
    gameState.soundEnabled = localStorage.getItem('moleGame_soundEnabled') !== 'false';
    gameState.volume = parseInt(localStorage.getItem('moleGame_volume')) || 100;
}

function saveGameData() {
    localStorage.setItem('moleGame_highScore', gameState.highScore);
    localStorage.setItem('moleGame_tutorialCompleted', gameState.tutorialCompleted);
    localStorage.setItem('moleGame_soundEnabled', gameState.soundEnabled);
    localStorage.setItem('moleGame_volume', gameState.volume);
}

// 画面表示切り替え
function showScreen(screenName) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.add('hidden');
    });

    const screenMap = {
        'tutorial': 'tutorialScreen',
        'difficulty': 'difficultyScreen',
        'game': 'gameScreen',
        'result': 'resultScreen',
        'options': 'optionsScreen'
    };

    if (screenMap[screenName]) {
        document.getElementById(screenMap[screenName]).classList.remove('hidden');
    }

    gameState.currentScreen = screenName;
}

// UI初期化
function initializeUI() {
    // 難易度選択ボタン
    document.getElementById('difficultyEasy').addEventListener('click', () => startGame('easy'));
    document.getElementById('difficultyNormal').addEventListener('click', () => startGame('normal'));
    document.getElementById('difficultyHard').addEventListener('click', () => startGame('hard'));

    // オプションボタン
    document.getElementById('optionsBtn').addEventListener('click', () => {
        showScreen('options');
        initializeOptions();
    });

    // チュートリアル
    document.getElementById('tutorialSkipBtn').addEventListener('click', () => {
        gameState.tutorialCompleted = true;
        saveGameData();
        showScreen('difficulty');
    });

    document.getElementById('tutorialStartBtn').addEventListener('click', () => {
        gameState.tutorialCompleted = true;
        saveGameData();
        showScreen('difficulty');
    });

    // オプション画面
    document.getElementById('optionsBackBtn').addEventListener('click', () => {
        showScreen('difficulty');
    });

    document.getElementById('retutorialBtn').addEventListener('click', () => {
        gameState.tutorialCompleted = false;
        saveGameData();
        showScreen('tutorial');
    });

    document.getElementById('resetScoreBtn').addEventListener('click', () => {
        if (confirm('ハイスコアをリセットしてもいいですか？')) {
            gameState.highScore = 0;
            localStorage.removeItem('moleGame_highScore');
            alert('ハイスコアをリセットしました。');
        }
    });

    // 一時停止・再開
    document.getElementById('pauseBtn').addEventListener('click', pauseGame);
    document.getElementById('resumeBtn').addEventListener('click', resumeGame);
    document.getElementById('pauseBackBtn').addEventListener('click', () => {
        gameState.isPaused = false;
        document.getElementById('pauseOverlay').classList.add('hidden');
        stopGame();
        cleanupGameLogic();
        showScreen('difficulty');
    });

    // リザルト画面
    document.getElementById('replayBtn').addEventListener('click', () => {
        startGame(gameState.difficulty);
    });

    document.getElementById('resultBackBtn').addEventListener('click', () => {
        showScreen('difficulty');
    });

    // 音声OFF/ONボタン
    document.getElementById('soundToggleBtn').addEventListener('click', toggleSound);
}

function initializeOptions() {
    const soundToggle = document.getElementById('soundToggle');
    const volumeSlider = document.getElementById('volumeSlider');
    const volumeValue = document.getElementById('volumeValue');

    soundToggle.checked = gameState.soundEnabled;
    volumeSlider.value = gameState.volume;
    volumeValue.textContent = gameState.volume + '%';

    soundToggle.addEventListener('change', (e) => {
        gameState.soundEnabled = e.target.checked;
        saveGameData();
        updateSoundIcon();
    });

    volumeSlider.addEventListener('input', (e) => {
        gameState.volume = e.target.value;
        volumeValue.textContent = gameState.volume + '%';
        saveGameData();
    });
}

function toggleSound() {
    gameState.soundEnabled = !gameState.soundEnabled;
    saveGameData();
    updateSoundIcon();
}

function updateSoundIcon() {
    const icon = document.getElementById('soundIcon');
    icon.textContent = gameState.soundEnabled ? '🔊' : '🔇';
}

function startGame(difficulty) {
    gameState.difficulty = difficulty;
    gameState.score = 0;
    gameState.timeLeft = 30;
    gameState.isPaused = false;
    gameState.stats = {
        totalClicks: 0,
        correctClicks: 0,
        leftClicks: 0,
        leftCorrect: 0,
        rightClicks: 0,
        rightCorrect: 0,
        currentCombo: 0,
        maxCombo: 0
    };

    showScreen('game');
    document.getElementById('currentScore').textContent = '0';

    // ゲーム初期化と開始
    setTimeout(() => {
        initializeGameField(difficulty);
        initializeGameLogic();
        startGameTimer();
        startMoleSpawning();
    }, 100);
}

function pauseGame() {
    if (gameState.currentScreen === 'game' && !gameState.isPaused) {
        gameState.isPaused = true;
        document.getElementById('pauseOverlay').classList.remove('hidden');
        stopMoleSpawning();
        stopGameTimer();
    }
}

function resumeGame() {
    if (gameState.currentScreen !== 'game') return;
    gameState.isPaused = false;
    document.getElementById('pauseOverlay').classList.add('hidden');
    startGameTimer();
    startMoleSpawning();
}

function stopGame() {
    stopGameTimer();
    stopMoleSpawning();
    hideAllMoles();
}

function endGame() {
    stopGameTimer();
    stopMoleSpawning();
    hideAllMoles();
    cleanupGameLogic();
    updateHighScore();
    showResultScreen();
}

function updateHighScore() {
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        saveGameData();
    }
}

function showResultScreen() {
    const stats = gameState.stats;
    const correctClicks = stats.leftCorrect + stats.rightCorrect;
    const accuracy = stats.totalClicks > 0
        ? Math.round((correctClicks / stats.totalClicks) * 100)
        : 0;
    const leftRate = stats.leftClicks > 0
        ? Math.round((stats.leftCorrect / stats.leftClicks) * 100)
        : 0;
    const rightRate = stats.rightClicks > 0
        ? Math.round((stats.rightCorrect / stats.rightClicks) * 100)
        : 0;

    document.getElementById('resultScore').textContent = gameState.score;
    document.getElementById('highScore').textContent = gameState.highScore;

    const newRecordBadge = document.getElementById('newRecordBadge');
    if (gameState.score === gameState.highScore && gameState.score > 0) {
        newRecordBadge.classList.remove('hidden');
    } else {
        newRecordBadge.classList.add('hidden');
    }

    document.getElementById('correctCount').textContent = `${correctClicks} / ${stats.totalClicks}`;
    document.getElementById('accuracy').textContent = `${accuracy}%`;
    document.getElementById('leftClickRate').textContent = `${leftRate}%`;
    document.getElementById('rightClickRate').textContent = `${rightRate}%`;
    document.getElementById('maxCombo').textContent = stats.maxCombo;

    showScreen('result');
}

// ウィンドウリサイズ時のフィールド再計算
function handleWindowResize() {
    if (gameState.currentScreen === 'game' && !gameState.isPaused) {
        const dimensions = calculateFieldDimensions(gameState.difficulty);
        const field = document.getElementById('gameField');
        field.style.width = dimensions.fieldWidth + 'px';
        field.style.height = dimensions.fieldHeight + 'px';
        field.style.gap = dimensions.gap + 'px';
        field.style.gridTemplateColumns = `repeat(${dimensions.cols}, 1fr)`;

        // 穴のサイズを更新
        document.querySelectorAll('.hole').forEach(hole => {
            hole.style.width = dimensions.holeSize + 'px';
            hole.style.height = dimensions.holeSize + 'px';
        });
    }
}

// 初期化処理
window.addEventListener('DOMContentLoaded', () => {
    // モバイルデバイス判定
    if (checkMobileDevice()) {
        document.getElementById('mobileWarning').classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        return;
    }

    // ゲームデータ読み込み
    loadGameData();

    // UI初期化
    initializeUI();

    // 初期画面表示
    if (gameState.tutorialCompleted) {
        showScreen('difficulty');
    } else {
        showScreen('tutorial');
    }

    updateSoundIcon();
});

// ウィンドウリサイズイベント
window.addEventListener('resize', handleWindowResize);
