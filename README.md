# Interactive Dartboard System 🎯

A modern, web-based interactive dartboard system designed for sports bars and entertainment venues. Features projection mapping, camera-based dart detection, touch panel controls, and comprehensive admin management.

## 🌟 Features

- **Multi-Screen Architecture**: Separate interfaces for projector display, touch panel, and admin control
- **Real-time Dart Detection**: Camera-based dart position detection with OpenCV
- **Projection Mapping**: Configurable dartboard overlay and scoring area projection
- **Multiple Game Modes**: Traditional 501, Cricket, Round the World, Shanghai
- **Touch-Optimized Interface**: Intuitive touch controls for players
- **Admin Portal**: Comprehensive system management with PIN authentication
- **Lifetime Statistics**: Player tracking and leaderboards
- **Modern Sports Bar Theme**: Professional, engaging visual design
- **Docker Containerized**: Easy deployment and scaling

## 🛠 System Requirements

### Hardware
- **Computer**: Intel NUC or Dell Optiplex (Windows/Linux)
- **Camera**: Dell 4K Webcam or compatible USB camera
- **Projector**: Any projector with HDMI input
- **Touch Screen**: Secondary touchscreen display
- **Dartboard**: Standard regulation dartboard

### Software
- Docker and Docker Compose
- Node.js 18+ (if running without Docker)
- OpenCV libraries
- USB camera drivers

## 🚀 Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Interactive-Dartboard
   ```

2. **Run with Docker**
   ```bash
   docker-compose up -d
   ```

3. **Access the interfaces**
   - Main Interface: `http://localhost:8080`
   - Projector Display: `http://localhost:8080/board`
   - Touch Panel: `http://localhost:8080/panel`
   - Admin Portal: `http://localhost:8080/admin`

## 📱 Interface Overview

### Projector Display (`/board`)
- Full-screen dartboard visualization
- Real-time score display
- Animation effects for dart hits
- Idle mode with advertisements/pricing
- Lifetime leaderboard display

### Touch Panel (`/panel`)
- Game setup and player management
- Manual score entry (backup to camera)
- Game statistics and progress
- Payment simulation interface
- Touch-optimized controls

### Admin Portal (`/admin`)
- **Authentication**: 6-digit PIN (default: 123456)
- **Projection Mapping**: Calibrate dartboard overlay position
- **Camera Settings**: Brightness, contrast, zoom, detection zones
- **Game Management**: Active game control and pricing
- **Statistics**: Detailed analytics and player data
- **System Settings**: Maintenance and configuration

## 🎮 Game Modes

### Traditional 501
Players start with 501 points and work down to exactly zero.

### Cricket
Players must hit each number 15-20 and the bullseye three times.

### Round the World
Players must hit numbers 1-20 in sequence, then bullseye.

### Shanghai
Players attempt to hit the designated number for each round.

## ⚙️ Configuration

### Camera Setup
1. Access Admin Portal → Camera Settings
2. Adjust brightness, contrast, and zoom
3. Define detection zones for dart scoring
4. Run auto-calibration for optimal settings

### Projection Mapping
1. Access Admin Portal → Projection Mapping
2. Position dartboard overlay using sliders
3. Adjust score area placement
4. Test mapping and save settings

### System Settings
- Change admin PIN
- Configure idle timeout
- Set animation speeds
- Network configuration
- Backup/restore data

## 🐳 Docker Deployment

The system is containerized for easy deployment:

```yaml
# docker-compose.yml
version: '3.8'
services:
  dartboard:
    build: .
    ports:
      - "8080:8080"
    volumes:
      - ./data:/app/data
    devices:
      - /dev/video0:/dev/video0
    privileged: true
```

### Environment Variables
- `NODE_ENV`: production/development
- `PORT`: Server port (default: 8080)
- `CAMERA_DEVICE`: Camera device ID (default: 0)

## 📁 Project Structure

```
Interactive-Dartboard/
├── server.js              # Main server application
├── camera.js              # Camera integration module
├── package.json           # Dependencies and scripts
├── Dockerfile             # Container configuration
├── docker-compose.yml     # Multi-container setup
├── public/                # Web assets
│   ├── index.html         # Main landing page
│   ├── board.html         # Projector display
│   ├── panel.html         # Touch panel interface
│   ├── admin.html         # Admin portal
│   ├── styles/            # CSS stylesheets
│   └── scripts/           # Client-side JavaScript
└── data/                  # Persistent data storage
    └── lifetime_scores.json
```

## 🔧 API Endpoints

### Game Management
- `GET /api/game-state` - Get current game state
- `POST /api/start-game` - Start new game
- `POST /api/score` - Submit score

### Statistics
- `GET /api/lifetime-scores` - Get player statistics

### Admin (Authentication Required)
- `POST /api/admin/login` - Admin authentication
- `POST /api/admin/projection-mapping` - Update projection settings
- `POST /api/admin/camera-settings` - Update camera configuration

## 🎯 Dart Detection

The system uses OpenCV for computer vision-based dart detection:

1. **Motion Detection**: Identifies movement in camera feed
2. **Object Recognition**: Locates dart objects using color/shape detection
3. **Position Mapping**: Maps camera coordinates to dartboard zones
4. **Score Calculation**: Determines score based on dart position

### Detection Zones
Configure custom zones in the admin panel for:
- Number segments (1-20)
- Single/Double/Triple rings
- Bull's eye and outer bull
- Miss area

## 📊 Statistics & Analytics

### Player Tracking
- Total games played
- Average score per throw
- Best single throw
- Lifetime point total

### System Analytics
- Games per day/week/month
- Revenue tracking
- Popular game modes
- Peak usage times

## 🔐 Security Features

- PIN-based admin authentication
- Session management
- Rate limiting on API endpoints
- Input validation and sanitization
- Secure camera access controls

## 🎨 Theming

The interface uses a modern sports bar theme with:
- Dark color scheme with gold accents
- Orbitron and Rajdhani fonts
- Smooth animations and transitions
- Touch-optimized button sizes
- Responsive design for various screen sizes

## 🛠 Maintenance

### Regular Tasks
- Clean camera lens
- Calibrate projection mapping
- Backup player statistics
- Update system software
- Check hardware connections

### Troubleshooting
- Camera not detected: Check USB connections and drivers
- Projection misaligned: Recalibrate mapping in admin panel
- Touch panel unresponsive: Restart system or check touch drivers
- Network issues: Verify network configuration and firewall

## 🤝 Support

For technical support or feature requests:
1. Check the troubleshooting section
2. Review system logs in Docker
3. Access admin diagnostics
4. Contact system administrator

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🎉 Acknowledgments

- OpenCV community for computer vision libraries
- Socket.IO for real-time communication
- Express.js for web server framework
- Sports bar industry for inspiration

---

**Interactive Dartboard System** - Bringing modern technology to classic pub games! 🍺🎯