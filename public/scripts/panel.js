// Touch panel functionality
const socket = io();

let gameState = {};
let currentScreen = 'start';
let selectedGameMode = 'traditional';
let playerCount = 2;
let gameStats = {
    totalThrows: 0,
    totalScore: 0,
    bestThrow: 0,
    throwsThisRound: 0
};

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    setupSocketListeners();
    updateConnectionStatus();
});

function setupEventListeners() {
    // Game mode selection
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            selectedGameMode = this.dataset.mode;
        });
    });
    
    // Prevent form submission on enter
    document.querySelectorAll('.player-input').forEach(input => {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
            }
        });
    });
    
    // Custom score input
    const customInput = document.getElementById('custom-score-input');
    if (customInput) {
        customInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                submitCustomScore();
            }
        });
    }
}

function setupSocketListeners() {
    socket.on('connect', () => {
        updateConnectionStatus(true);
    });
    
    socket.on('disconnect', () => {
        updateConnectionStatus(false);
    });
    
    socket.on('game-state', (state) => {
        gameState = state;
        updateGameDisplay();
    });
    
    socket.on('game-started', (state) => {
        gameState = state;
        showGameScreen();
        updateGameDisplay();
    });
    
    socket.on('score-update', (data) => {
        gameState = data.gameState;
        updateGameDisplay();
        updateGameStats(data.score);
    });
    
    socket.on('camera-update', (settings) => {
        updateCameraStatus(settings);
    });
}

function showStartScreen() {
    switchScreen('start');
}

function showGameSetup() {
    switchScreen('setup');
}

function showGameScreen() {
    switchScreen('game');
}

function showGameOverScreen() {
    switchScreen('game-over');
}

function switchScreen(screenName) {
    // Hide all screens
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    
    // Show target screen
    const targetScreen = document.getElementById(`${screenName}-screen`);
    if (targetScreen) {
        targetScreen.classList.add('active');
        currentScreen = screenName;
    }
}

function addPlayer() {
    if (playerCount < 8) {
        playerCount++;
        const playerInputs = document.querySelector('.player-inputs');
        const newInput = document.createElement('input');
        newInput.type = 'text';
        newInput.className = 'player-input';
        newInput.placeholder = `Player ${playerCount} Name`;
        newInput.maxLength = 15;
        playerInputs.appendChild(newInput);
        
        document.querySelector('.player-count').textContent = `${playerCount} Players`;
    }
}

function startGame() {
    const playerInputs = document.querySelectorAll('.player-input');
    const players = [];
    
    playerInputs.forEach((input, index) => {
        const name = input.value.trim();
        if (name) {
            players.push(name);
        } else {
            players.push(`Player ${index + 1}`);
        }
    });
    
    if (players.length < 2) {
        alert('At least 2 players are required!');
        return;
    }
    
    // Show payment modal in a real implementation
    // For now, simulate payment success
    setTimeout(() => {
        socket.emit('start-game', {
            players: players,
            gameMode: selectedGameMode
        });
        
        // Reset game stats
        gameStats = {
            totalThrows: 0,
            totalScore: 0,
            bestThrow: 0,
            throwsThisRound: 0
        };
        
        showGameScreen();
    }, 500);
}

function quickScore(score) {
    if (!gameState.currentGame) return;
    
    const currentPlayer = gameState.players[gameState.currentPlayer];
    submitScore(currentPlayer, score);
}

function submitCustomScore() {
    const input = document.getElementById('custom-score-input');
    const score = parseInt(input.value);
    
    if (isNaN(score) || score < 0 || score > 180) {
        alert('Please enter a valid score between 0 and 180');
        return;
    }
    
    if (!gameState.currentGame) return;
    
    const currentPlayer = gameState.players[gameState.currentPlayer];
    submitScore(currentPlayer, score);
    input.value = '';
}

function submitScore(player, score) {
    fetch('/api/score', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            player: player,
            score: score,
            zone: 'manual'
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            gameState = data.gameState;
            updateGameDisplay();
            updateGameStats(score);
            
            // Check for game over conditions
            checkGameOver();
        }
    })
    .catch(error => {
        console.error('Error submitting score:', error);
    });
}

function updateGameDisplay() {
    if (!gameState.currentGame) return;
    
    // Update current game mode
    const gameModeElement = document.getElementById('current-game-mode');
    if (gameModeElement) {
        gameModeElement.textContent = getGameModeDisplay(gameState.gameMode);
    }
    
    // Update current player info
    const currentPlayer = gameState.players[gameState.currentPlayer];
    const currentPlayerName = document.getElementById('current-player-name');
    const currentPlayerScore = document.getElementById('current-player-score');
    
    if (currentPlayerName && currentPlayerScore && currentPlayer) {
        currentPlayerName.textContent = currentPlayer;
        currentPlayerScore.textContent = gameState.scores[currentPlayer] || 0;
    }
    
    // Update throws left (simplified - would be more complex in real implementation)
    const throwsLeft = document.getElementById('throws-left');
    if (throwsLeft) {
        throwsLeft.textContent = 3 - gameStats.throwsThisRound;
    }
}

function updateGameStats(score) {
    gameStats.totalThrows++;
    gameStats.totalScore += score;
    gameStats.throwsThisRound++;
    
    if (score > gameStats.bestThrow) {
        gameStats.bestThrow = score;
    }
    
    if (gameStats.throwsThisRound >= 3) {
        gameStats.throwsThisRound = 0;
        // Move to next player (simplified)
        if (gameState.players) {
            gameState.currentPlayer = (gameState.currentPlayer + 1) % gameState.players.length;
        }
    }
    
    // Update stats display
    const totalThrowsElement = document.getElementById('total-throws');
    const averageScoreElement = document.getElementById('average-score');
    const bestThrowElement = document.getElementById('best-throw');
    
    if (totalThrowsElement) {
        totalThrowsElement.textContent = gameStats.totalThrows;
    }
    
    if (averageScoreElement) {
        const average = gameStats.totalThrows > 0 ? 
            Math.round(gameStats.totalScore / gameStats.totalThrows) : 0;
        averageScoreElement.textContent = average;
    }
    
    if (bestThrowElement) {
        bestThrowElement.textContent = gameStats.bestThrow;
    }
}

function checkGameOver() {
    if (!gameState.scores) return;
    
    if (gameState.gameMode === 'traditional') {
        // Check if any player reached exactly 0
        for (const [player, score] of Object.entries(gameState.scores)) {
            if (score === 0) {
                endGameWithWinner(player, score);
                return;
            }
        }
    }
    
    // Add other game mode win conditions here
}

function endGameWithWinner(winner, finalScore) {
    // Update winner display
    const winnerNameElement = document.getElementById('winner-name');
    const winnerScoreElement = document.getElementById('winner-score');
    
    if (winnerNameElement) winnerNameElement.textContent = winner;
    if (winnerScoreElement) winnerScoreElement.textContent = finalScore;
    
    // Generate final stats
    generateFinalStats();
    
    showGameOverScreen();
}

function generateFinalStats() {
    const finalStatsList = document.getElementById('final-stats-list');
    if (!finalStatsList) return;
    
    finalStatsList.innerHTML = `
        <div class="final-stat">
            <span>Total Throws:</span>
            <span>${gameStats.totalThrows}</span>
        </div>
        <div class="final-stat">
            <span>Average Score:</span>
            <span>${gameStats.totalThrows > 0 ? Math.round(gameStats.totalScore / gameStats.totalThrows) : 0}</span>
        </div>
        <div class="final-stat">
            <span>Best Throw:</span>
            <span>${gameStats.bestThrow}</span>
        </div>
        <div class="final-stat">
            <span>Total Score:</span>
            <span>${gameStats.totalScore}</span>
        </div>
    `;
}

function endGame() {
    if (confirm('Are you sure you want to end the current game?')) {
        gameState.currentGame = null;
        socket.emit('end-game');
        showStartScreen();
    }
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

function updateConnectionStatus(connected = true) {
    const statusElement = document.getElementById('connection-status');
    if (statusElement) {
        if (connected) {
            statusElement.textContent = 'Connected';
            statusElement.className = 'connected';
        } else {
            statusElement.textContent = 'Disconnected';
            statusElement.className = 'disconnected';
        }
    }
}

function updateCameraStatus(settings) {
    const statusElement = document.getElementById('camera-status');
    if (statusElement) {
        statusElement.textContent = 'Camera Ready';
        statusElement.className = 'ready';
    }
}

// Payment modal functions (simplified)
function showPaymentModal() {
    const modal = document.getElementById('payment-modal');
    if (modal) {
        modal.classList.add('active');
    }
}

function closePaymentModal() {
    const modal = document.getElementById('payment-modal');
    if (modal) {
        modal.classList.remove('active');
    }
}

function simulatePayment() {
    closePaymentModal();
    // Continue with game start
    return true;
}

// Touch optimizations
document.addEventListener('touchstart', function(e) {
    // Prevent double-tap zoom
    if (e.touches.length > 1) {
        e.preventDefault();
    }
});

// Prevent context menu on long press
document.addEventListener('contextmenu', function(e) {
    e.preventDefault();
});

// Handle orientation changes
window.addEventListener('orientationchange', function() {
    setTimeout(function() {
        updateGameDisplay();
    }, 100);
});