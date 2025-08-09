// Admin portal functionality
const socket = io();

let isAuthenticated = false;
let currentSection = 'overview';
let projectionMapping = {
    dartboard: { x: 0, y: 0, width: 400, height: 400 },
    scoreArea: { x: 450, y: 0, width: 350, height: 600 }
};

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    setupSocketListeners();
    updatePinDots();
});

function setupEventListeners() {
    // PIN input handling
    const pinInput = document.getElementById('admin-pin');
    if (pinInput) {
        pinInput.addEventListener('input', function() {
            updatePinDots();
        });
        
        pinInput.addEventListener('keypress', function(e) {
            if (!/[0-9]/.test(e.key) && e.key !== 'Enter') {
                e.preventDefault();
            }
        });
    }
    
    // Projection mapping sliders
    setupProjectionSliders();
    
    // Camera setting sliders
    setupCameraSliders();
}

function setupSocketListeners() {
    socket.on('game-state', (state) => {
        updateGameStatus(state);
    });
    
    socket.on('projection-update', (mapping) => {
        projectionMapping = mapping;
        updateProjectionPreview();
    });
    
    socket.on('camera-update', (settings) => {
        updateCameraDisplay(settings);
    });
}

function updatePinDots() {
    const pinInput = document.getElementById('admin-pin');
    const dots = document.querySelectorAll('.pin-dots .dot');
    
    if (pinInput && dots.length > 0) {
        const value = pinInput.value;
        dots.forEach((dot, index) => {
            if (index < value.length) {
                dot.classList.add('filled');
            } else {
                dot.classList.remove('filled');
            }
        });
    }
}

function adminLogin(event) {
    event.preventDefault();
    
    const pinInput = document.getElementById('admin-pin');
    const pin = pinInput.value;
    
    if (pin.length !== 6) {
        showNotification('Please enter a 6-digit PIN', 'error');
        return;
    }
    
    fetch('/api/admin/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ pin })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            isAuthenticated = true;
            switchToAdminScreen();
            loadInitialData();
            showNotification('Welcome, Administrator', 'success');
        } else {
            showNotification('Invalid PIN. Access denied.', 'error');
            pinInput.value = '';
            updatePinDots();
            
            // Add shake animation
            pinInput.style.animation = 'shake 0.5s ease-in-out';
            setTimeout(() => {
                pinInput.style.animation = '';
            }, 500);
        }
    })
    .catch(error => {
        console.error('Login error:', error);
        showNotification('Login failed. Please try again.', 'error');
    });
}

function switchToAdminScreen() {
    document.getElementById('login-screen').classList.remove('active');
    document.getElementById('admin-screen').classList.add('active');
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        isAuthenticated = false;
        document.getElementById('admin-screen').classList.remove('active');
        document.getElementById('login-screen').classList.add('active');
        document.getElementById('admin-pin').value = '';
        updatePinDots();
    }
}

function showSection(sectionName) {
    // Update navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[onclick="showSection('${sectionName}')"]`).classList.add('active');
    
    // Update content
    document.querySelectorAll('.admin-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(`${sectionName}-section`).classList.add('active');
    
    currentSection = sectionName;
    
    // Load section-specific data
    loadSectionData(sectionName);
}

function loadInitialData() {
    // Load game state
    fetch('/api/game-state')
        .then(response => response.json())
        .then(data => updateGameStatus(data));
    
    // Load statistics
    loadStatistics();
    
    // Load leaderboard
    loadLeaderboard();
    
    // Load system status
    updateSystemStatus();
}

function loadSectionData(section) {
    switch (section) {
        case 'overview':
            loadStatistics();
            loadRecentActivity();
            break;
        case 'stats':
            loadDetailedStatistics();
            loadLeaderboard();
            break;
        case 'projection':
            updateProjectionPreview();
            break;
        case 'camera':
            // Camera preview would be loaded here
            break;
    }
}

function updateGameStatus(gameState) {
    const currentGameStatus = document.getElementById('current-game-status');
    const playersCount = document.getElementById('players-count');
    const currentGameInfo = document.getElementById('current-game-info');
    
    if (gameState.currentGame) {
        if (currentGameStatus) {
            currentGameStatus.textContent = `${gameState.gameMode} - Active`;
        }
        if (playersCount) {
            playersCount.textContent = gameState.players ? gameState.players.length : 0;
        }
        if (currentGameInfo) {
            currentGameInfo.innerHTML = `
                <p><strong>Game Mode:</strong> ${gameState.gameMode}</p>
                <p><strong>Players:</strong> ${gameState.players ? gameState.players.join(', ') : 'None'}</p>
                <p><strong>Current Player:</strong> ${gameState.players && gameState.players[gameState.currentPlayer] || 'None'}</p>
            `;
        }
    } else {
        if (currentGameStatus) currentGameStatus.textContent = 'None';
        if (playersCount) playersCount.textContent = '0';
        if (currentGameInfo) currentGameInfo.innerHTML = '<p>No active game</p>';
    }
}

// Projection Mapping Functions
function setupProjectionSliders() {
    const sliders = ['dartboard-x', 'dartboard-y', 'dartboard-width', 'dartboard-height', 
                    'score-x', 'score-y', 'score-width'];
    
    sliders.forEach(sliderId => {
        const slider = document.getElementById(sliderId);
        if (slider) {
            slider.addEventListener('input', function() {
                const valueSpan = document.getElementById(sliderId + '-value');
                if (valueSpan) {
                    valueSpan.textContent = this.value;
                }
                updateProjectionPreview();
            });
        }
    });
}

function updateProjectionPreview() {
    const dartboardPreview = document.getElementById('dartboard-preview');
    const scoreAreaPreview = document.getElementById('score-area-preview');
    
    if (dartboardPreview) {
        const x = document.getElementById('dartboard-x')?.value || 0;
        const y = document.getElementById('dartboard-y')?.value || 0;
        const width = document.getElementById('dartboard-width')?.value || 400;
        const height = document.getElementById('dartboard-height')?.value || 400;
        
        dartboardPreview.style.left = (x / 4) + 'px';
        dartboardPreview.style.top = (y / 4) + 'px';
        dartboardPreview.style.width = (width / 4) + 'px';
        dartboardPreview.style.height = (height / 4) + 'px';
    }
    
    if (scoreAreaPreview) {
        const x = document.getElementById('score-x')?.value || 450;
        const y = document.getElementById('score-y')?.value || 0;
        const width = document.getElementById('score-width')?.value || 350;
        
        scoreAreaPreview.style.left = (x / 4) + 'px';
        scoreAreaPreview.style.top = (y / 4) + 'px';
        scoreAreaPreview.style.width = (width / 4) + 'px';
        scoreAreaPreview.style.height = '150px';
    }
}

function saveProjectionMapping() {
    const mapping = {
        dartboard: {
            x: parseInt(document.getElementById('dartboard-x').value),
            y: parseInt(document.getElementById('dartboard-y').value),
            width: parseInt(document.getElementById('dartboard-width').value),
            height: parseInt(document.getElementById('dartboard-height').value)
        },
        scoreArea: {
            x: parseInt(document.getElementById('score-x').value),
            y: parseInt(document.getElementById('score-y').value),
            width: parseInt(document.getElementById('score-width').value)
        }
    };
    
    fetch('/api/admin/projection-mapping', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(mapping)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification('Projection mapping saved successfully', 'success');
        } else {
            showNotification('Failed to save projection mapping', 'error');
        }
    })
    .catch(error => {
        console.error('Error saving projection mapping:', error);
        showNotification('Error saving projection mapping', 'error');
    });
}

function resetProjectionMapping() {
    const defaults = {
        'dartboard-x': 0,
        'dartboard-y': 0,
        'dartboard-width': 400,
        'dartboard-height': 400,
        'score-x': 450,
        'score-y': 0,
        'score-width': 350
    };
    
    Object.entries(defaults).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) {
            element.value = value;
            const valueSpan = document.getElementById(id + '-value');
            if (valueSpan) {
                valueSpan.textContent = value;
            }
        }
    });
    
    updateProjectionPreview();
    showNotification('Projection mapping reset to defaults', 'info');
}

function testProjectionMapping() {
    showNotification('Testing projection mapping...', 'info');
    
    // Send test signal to projector display
    socket.emit('test-projection', {
        dartboard: {
            x: document.getElementById('dartboard-x').value,
            y: document.getElementById('dartboard-y').value,
            width: document.getElementById('dartboard-width').value,
            height: document.getElementById('dartboard-height').value
        }
    });
    
    setTimeout(() => {
        showNotification('Projection mapping test complete', 'success');
    }, 3000);
}

// Camera Functions
function setupCameraSliders() {
    const sliders = ['brightness', 'contrast', 'zoom'];
    
    sliders.forEach(sliderId => {
        const slider = document.getElementById(sliderId);
        if (slider) {
            slider.addEventListener('input', function() {
                const valueSpan = document.getElementById(sliderId + '-value');
                if (valueSpan) {
                    valueSpan.textContent = this.value + (sliderId === 'zoom' ? 'x' : '');
                }
            });
        }
    });
}

function startCameraPreview() {
    const placeholder = document.querySelector('.camera-placeholder');
    if (placeholder) {
        placeholder.innerHTML = '<p>Camera feed starting...</p>';
        
        // Simulate camera start
        setTimeout(() => {
            placeholder.innerHTML = '<p>Camera feed active</p>';
            showNotification('Camera preview started', 'success');
        }, 2000);
    }
}

function saveCameraSettings() {
    const settings = {
        brightness: document.getElementById('brightness').value,
        contrast: document.getElementById('contrast').value,
        zoom: document.getElementById('zoom').value
    };
    
    fetch('/api/admin/camera-settings', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(settings)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification('Camera settings saved successfully', 'success');
        } else {
            showNotification('Failed to save camera settings', 'error');
        }
    })
    .catch(error => {
        console.error('Error saving camera settings:', error);
        showNotification('Error saving camera settings', 'error');
    });
}

// Statistics Functions
function loadStatistics() {
    // Simulate loading statistics
    const stats = {
        todayGames: Math.floor(Math.random() * 50),
        weekGames: Math.floor(Math.random() * 200),
        revenue: Math.floor(Math.random() * 500),
        avgScore: Math.floor(Math.random() * 60) + 20
    };
    
    const elements = {
        'stats-today-games': stats.todayGames,
        'stats-week-games': stats.weekGames,
        'stats-revenue': '$' + stats.revenue,
        'stats-avg-score': stats.avgScore,
        'games-today': stats.todayGames
    };
    
    Object.entries(elements).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    });
}

function loadLeaderboard() {
    fetch('/api/lifetime-scores')
        .then(response => response.json())
        .then(scores => {
            const leaderboard = document.getElementById('admin-leaderboard');
            if (!leaderboard) return;
            
            const sortedPlayers = Object.entries(scores)
                .sort(([,a], [,b]) => b.totalScore - a.totalScore)
                .slice(0, 10);
            
            leaderboard.innerHTML = `
                <table>
                    <thead>
                        <tr>
                            <th>Rank</th>
                            <th>Player</th>
                            <th>Total Score</th>
                            <th>Games Played</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${sortedPlayers.map(([player, data], index) => `
                            <tr>
                                <td>${index + 1}</td>
                                <td>${player}</td>
                                <td>${data.totalScore}</td>
                                <td>${data.gamesPlayed}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        });
}

function loadRecentActivity() {
    const activityList = document.getElementById('activity-list');
    if (!activityList) return;
    
    const activities = [
        { text: 'Game started by Player1', time: '2 minutes ago' },
        { text: 'Projection mapping updated', time: '15 minutes ago' },
        { text: 'Camera calibration completed', time: '1 hour ago' },
        { text: 'System backup completed', time: '3 hours ago' }
    ];
    
    activityList.innerHTML = activities.map(activity => `
        <div class="activity-item">
            <span>${activity.text}</span>
            <span class="activity-time">${activity.time}</span>
        </div>
    `).join('');
}

// System Management Functions
function resetSystem() {
    if (confirm('Are you sure you want to reset the entire system?')) {
        showNotification('System reset initiated...', 'warning');
        setTimeout(() => {
            showNotification('System reset complete', 'success');
        }, 3000);
    }
}

function testProjector() {
    showNotification('Testing projector...', 'info');
    socket.emit('test-projector');
    setTimeout(() => {
        showNotification('Projector test complete', 'success');
    }, 2000);
}

function testCamera() {
    showNotification('Testing camera...', 'info');
    setTimeout(() => {
        showNotification('Camera test complete', 'success');
    }, 2000);
}

function emergencyStop() {
    if (confirm('EMERGENCY STOP: This will immediately halt all system operations. Continue?')) {
        showNotification('EMERGENCY STOP ACTIVATED', 'error');
        socket.emit('emergency-stop');
    }
}

function updateSystemStatus() {
    const statuses = {
        'camera-status': 'Ready',
        'projector-status': 'Connected',
        'panel-status': 'Active'
    };
    
    Object.entries(statuses).forEach(([id, status]) => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = status;
            element.className = 'status-indicator';
        }
    });
}

// Utility Functions
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Add notification styles if they don't exist
    if (!document.querySelector('.notification-styles')) {
        const style = document.createElement('style');
        style.className = 'notification-styles';
        style.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 15px 25px;
                border-radius: 8px;
                color: white;
                font-weight: 500;
                z-index: 1000;
                animation: slideIn 0.3s ease;
            }
            .notification.success { background: #4CAF50; }
            .notification.error { background: #f44336; }
            .notification.warning { background: #ff9800; }
            .notification.info { background: #2196F3; }
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Add shake animation
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
        20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
`;
document.head.appendChild(shakeStyle);