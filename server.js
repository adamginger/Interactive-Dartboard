const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const cors = require('cors');
const fs = require('fs');
const DartboardCamera = require('./camera-simple');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 8080;

// Initialize camera
const camera = new DartboardCamera();
camera.initialize().then(success => {
  if (success) {
    camera.startDetection();
  }
});

// Handle camera dart detection
camera.on('dart-detected', (data) => {
  const score = camera.getDartScore(data.x, data.y);
  console.log('Dart detected:', data, 'Score:', score);
  io.emit('dart-animation', data);
  
  // Auto-score if game is active
  if (gameState.currentGame && gameState.players.length > 0) {
    const currentPlayer = gameState.players[gameState.currentPlayer];
    // Auto-submit the detected score
    setTimeout(() => {
      io.emit('auto-score', { player: currentPlayer, score: score.score, zone: score.zone });
    }, 1000);
  }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize game state
let gameState = {
  currentGame: null,
  players: [],
  scores: {},
  currentPlayer: 0,
  gameMode: 'traditional',
  projectionMapping: {
    dartboard: { x: 0, y: 0, width: 400, height: 400 },
    scoreArea: { x: 450, y: 0, width: 350, height: 600 }
  },
  cameraSettings: {
    zoom: 1.0,
    brightness: 0,
    contrast: 0,
    zones: []
  }
};

// Load persistent data
const scoresFile = path.join(dataDir, 'lifetime_scores.json');
let lifetimeScores = {};
if (fs.existsSync(scoresFile)) {
  try {
    lifetimeScores = JSON.parse(fs.readFileSync(scoresFile, 'utf8'));
  } catch (e) {
    console.log('Creating new lifetime scores file');
  }
}

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Projector display (Screen 1)
app.get('/board', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'board.html'));
});

// Touch panel controller (Screen 2)
app.get('/panel', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'panel.html'));
});

// Admin portal (remote access)
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// API Routes
app.get('/api/game-state', (req, res) => {
  res.json(gameState);
});

app.post('/api/start-game', (req, res) => {
  const { players, gameMode } = req.body;
  gameState.currentGame = Date.now();
  gameState.players = players;
  gameState.gameMode = gameMode || 'traditional';
  gameState.currentPlayer = 0;
  gameState.scores = {};
  
  // Initialize scores based on game mode
  players.forEach(player => {
    gameState.scores[player] = gameMode === 'traditional' ? 501 : 0;
  });
  
  io.emit('game-started', gameState);
  res.json({ success: true, gameState });
});

app.post('/api/score', (req, res) => {
  const { player, score, zone } = req.body;
  
  if (!gameState.currentGame) {
    return res.status(400).json({ error: 'No active game' });
  }
  
  // Update score based on game mode
  if (gameState.gameMode === 'traditional') {
    gameState.scores[player] -= score;
    if (gameState.scores[player] < 0) {
      gameState.scores[player] += score; // Bust
    }
  } else {
    gameState.scores[player] += score;
  }
  
  // Update lifetime scores
  if (!lifetimeScores[player]) {
    lifetimeScores[player] = { totalScore: 0, gamesPlayed: 0 };
  }
  lifetimeScores[player].totalScore += score;
  
  // Save to file
  fs.writeFileSync(scoresFile, JSON.stringify(lifetimeScores, null, 2));
  
  io.emit('score-update', { player, score, zone, gameState });
  res.json({ success: true, gameState });
});

app.get('/api/lifetime-scores', (req, res) => {
  res.json(lifetimeScores);
});

app.post('/api/admin/login', (req, res) => {
  const { pin } = req.body;
  // Simple PIN authentication - in production, use proper hashing
  if (pin === '123456') {
    res.json({ success: true, token: 'admin-token' });
  } else {
    res.status(401).json({ error: 'Invalid PIN' });
  }
});

app.post('/api/admin/projection-mapping', (req, res) => {
  gameState.projectionMapping = { ...gameState.projectionMapping, ...req.body };
  io.emit('projection-update', gameState.projectionMapping);
  res.json({ success: true });
});

app.post('/api/admin/camera-settings', (req, res) => {
  gameState.cameraSettings = { ...gameState.cameraSettings, ...req.body };
  io.emit('camera-update', gameState.cameraSettings);
  res.json({ success: true });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.emit('game-state', gameState);
  
  socket.on('dart-detected', (data) => {
    const { x, y, confidence } = data;
    // Process dart detection
    io.emit('dart-animation', { x, y, confidence });
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Interactive Dartboard Server running on port ${PORT}`);
  console.log(`Projector Display: http://localhost:${PORT}/board`);
  console.log(`Touch Panel: http://localhost:${PORT}/panel`);
  console.log(`Admin Portal: http://localhost:${PORT}/admin`);
});