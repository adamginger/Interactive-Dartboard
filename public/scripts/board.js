// Board display functionality
const socket = io();

let gameState = {};
let idleSlideIndex = 0;
let idleTimer = null;
let adminClickCount = 0;
let adminClickTimer = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    startIdleMode();
    setupSocketListeners();
});

function setupSocketListeners() {
    socket.on('game-state', (state) => {
        gameState = state;
        updateDisplay();
    });
    
    socket.on('game-started', (state) => {
        gameState = state;
        exitIdleMode();
        updateDisplay();
    });
    
    socket.on('score-update', (data) => {
        const { player, score, zone } = data;
        gameState = data.gameState;
        updateDisplay();
        showScoreAnimation(score, zone);
        addThrowToHistory(player, score, zone);
    });
    
    socket.on('dart-animation', (data) => {
        showDartHitEffect(data.x, data.y);
    });
    
    socket.on('projection-update', (mapping) => {
        updateProjectionMapping(mapping);
    });
}

function updateDisplay() {
    if (!gameState.currentGame) {
        startIdleMode();
        return;
    }
    
    exitIdleMode();
    
    // Update game info
    document.getElementById('game-mode').textContent = getGameModeDisplay(gameState.gameMode);
    
    // Update player scores
    updatePlayerScores();
    
    // Update leaderboard
    updateLeaderboard();
}

function getGameModeDisplay(mode) {
    const modes = {
        'traditional': 'Traditional 501',
        'cricket': 'Cricket',
        'round-world': 'Round the World',
        'shanghai': 'Shanghai'
    };
    return modes[mode] || mode;
}

function updatePlayerScores() {
    const container = document.getElementById('current-players');
    container.innerHTML = '';
    
    gameState.players.forEach((player, index) => {
        const playerDiv = document.createElement('div');
        playerDiv.className = `player-score ${index === gameState.currentPlayer ? 'active' : ''}`;
        
        playerDiv.innerHTML = `
            <div class="player-name">${player}</div>
            <div class="score">${gameState.scores[player] || 0}</div>
            <div class="throws-left">3</div>
        `;
        
        container.appendChild(playerDiv);
    });
}

function updateLeaderboard() {
    fetch('/api/lifetime-scores')
        .then(response => response.json())
        .then(scores => {
            const container = document.querySelector('.leaderboard-list');
            container.innerHTML = '';
            
            const sortedPlayers = Object.entries(scores)
                .sort(([,a], [,b]) => b.totalScore - a.totalScore)
                .slice(0, 5);
            
            sortedPlayers.forEach(([player, data], index) => {
                const item = document.createElement('div');
                item.className = 'leaderboard-item';
                item.innerHTML = `
                    <span>${index + 1}. ${player}</span>
                    <span>${data.totalScore}</span>
                `;
                container.appendChild(item);
            });
        });
}

function showDartHitEffect(x, y) {
    const effect = document.createElement('div');
    effect.className = 'dart-hit-effect';
    effect.style.left = x + 'px';
    effect.style.top = y + 'px';
    
    document.getElementById('dart-animation').appendChild(effect);
    
    setTimeout(() => {
        effect.remove();
    }, 2000);
}

function showScoreAnimation(score, zone) {
    const popup = document.createElement('div');
    popup.className = 'score-popup';
    popup.textContent = `${score}`;
    popup.style.left = Math.random() * (window.innerWidth - 200) + 'px';
    popup.style.top = Math.random() * (window.innerHeight - 100) + 'px';
    
    document.getElementById('score-animation').appendChild(popup);
    
    setTimeout(() => {
        popup.remove();
    }, 3000);
}

function addThrowToHistory(player, score, zone) {
    const historyContainer = document.querySelector('.throw-history');
    const throwItem = document.createElement('div');
    throwItem.className = 'throw-item';
    throwItem.innerHTML = `
        <strong>${player}</strong> scored <strong>${score}</strong> in zone ${zone}
        <small style="float: right;">${new Date().toLocaleTimeString()}</small>
    `;
    
    historyContainer.insertBefore(throwItem, historyContainer.firstChild);
    
    // Keep only last 10 throws
    while (historyContainer.children.length > 10) {
        historyContainer.removeChild(historyContainer.lastChild);
    }
}

function startIdleMode() {
    const idleDisplay = document.getElementById('idle-display');
    idleDisplay.classList.remove('hidden');
    
    idleTimer = setInterval(() => {
        const slides = document.querySelectorAll('.slide');
        slides[idleSlideIndex].classList.remove('active');
        idleSlideIndex = (idleSlideIndex + 1) % slides.length;
        slides[idleSlideIndex].classList.add('active');
    }, 5000);
}

function exitIdleMode() {
    const idleDisplay = document.getElementById('idle-display');
    idleDisplay.classList.add('hidden');
    
    if (idleTimer) {
        clearInterval(idleTimer);
        idleTimer = null;
    }
}

function updateProjectionMapping(mapping) {
    const dartboard = document.getElementById('dartboard-overlay');
    const scoreArea = document.getElementById('score-area');
    
    if (mapping.dartboard) {
        dartboard.style.left = mapping.dartboard.x + 'px';
        dartboard.style.top = mapping.dartboard.y + 'px';
        dartboard.style.width = mapping.dartboard.width + 'px';
        dartboard.style.height = mapping.dartboard.height + 'px';
    }
    
    if (mapping.scoreArea) {
        scoreArea.style.width = mapping.scoreArea.width + 'px';
        scoreArea.style.height = mapping.scoreArea.height + 'px';
    }
}

function handleLogoClick() {
    adminClickCount++;
    
    if (adminClickTimer) {
        clearTimeout(adminClickTimer);
    }
    
    adminClickTimer = setTimeout(() => {
        adminClickCount = 0;
    }, 5000);
    
    if (adminClickCount >= 5) {
        // Redirect to admin after 5 clicks within 5 seconds
        window.location.href = '/admin';
    }
}

// Keyboard shortcuts for testing
document.addEventListener('keydown', function(e) {
    if (e.key === 'a' && e.ctrlKey) {
        e.preventDefault();
        window.location.href = '/admin';
    }
    
    if (e.key === 'p' && e.ctrlKey) {
        e.preventDefault();
        window.location.href = '/panel';
    }
});