// Simplified camera integration for demo (without OpenCV dependencies)
const EventEmitter = require('events');

class DartboardCamera extends EventEmitter {
    constructor() {
        super();
        this.isRunning = false;
        this.settings = {
            brightness: 0,
            contrast: 0,
            zoom: 1.0,
            detectionZones: []
        };
        this.simulationInterval = null;
    }

    async initialize(deviceId = 0) {
        try {
            console.log('Camera initialized successfully (simulation mode)');
            return true;
        } catch (error) {
            console.error('Camera initialization failed:', error.message);
            return false;
        }
    }

    startDetection() {
        if (this.isRunning) {
            return false;
        }

        this.isRunning = true;
        console.log('Dart detection started (simulation mode)');
        
        // Simulate dart detection every 5-10 seconds for demo
        this.simulationInterval = setInterval(() => {
            if (this.isRunning) {
                this.simulateDartHit();
            }
        }, Math.random() * 5000 + 5000);
        
        return true;
    }

    stopDetection() {
        this.isRunning = false;
        if (this.simulationInterval) {
            clearInterval(this.simulationInterval);
            this.simulationInterval = null;
        }
        console.log('Dart detection stopped');
    }

    simulateDartHit() {
        // Simulate random dart positions on dartboard
        const x = Math.random() * 400 + 100; // Random position
        const y = Math.random() * 400 + 100;
        const confidence = Math.random() * 0.5 + 0.5; // 0.5 to 1.0
        
        this.emit('dart-detected', {
            x: Math.round(x),
            y: Math.round(y),
            confidence: confidence,
            timestamp: Date.now()
        });
    }

    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        console.log('Camera settings updated:', this.settings);
    }

    addDetectionZone(zone) {
        this.settings.detectionZones.push({
            id: Date.now().toString(),
            x: zone.x,
            y: zone.y,
            width: zone.width,
            height: zone.height,
            value: zone.value,
            multiplier: zone.multiplier || 1
        });
    }

    removeDetectionZone(zoneId) {
        this.settings.detectionZones = this.settings.detectionZones.filter(
            zone => zone.id !== zoneId
        );
    }

    clearDetectionZones() {
        this.settings.detectionZones = [];
    }

    getDartScore(x, y) {
        // Check which zone the dart landed in
        for (const zone of this.settings.detectionZones) {
            if (x >= zone.x && x <= zone.x + zone.width &&
                y >= zone.y && y <= zone.y + zone.height) {
                return {
                    zone: zone.id,
                    value: zone.value,
                    multiplier: zone.multiplier,
                    score: zone.value * zone.multiplier
                };
            }
        }
        
        // Simulate scoring based on distance from center (simplified)
        const centerX = 200;
        const centerY = 200;
        const distance = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));
        
        if (distance < 20) {
            return { zone: 'bull', value: 50, multiplier: 1, score: 50 };
        } else if (distance < 40) {
            return { zone: '25', value: 25, multiplier: 1, score: 25 };
        } else if (distance < 160) {
            const numbers = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
            const angle = Math.atan2(y - centerY, x - centerX);
            const normalizedAngle = (angle + Math.PI) / (2 * Math.PI);
            const segmentIndex = Math.floor(normalizedAngle * 20);
            const value = numbers[segmentIndex] || 20;
            
            // Simulate single/double/triple based on distance
            if (distance > 140) {
                return { zone: 'double', value: value, multiplier: 2, score: value * 2 };
            } else if (distance > 120 && distance < 130) {
                return { zone: 'triple', value: value, multiplier: 3, score: value * 3 };
            } else {
                return { zone: 'single', value: value, multiplier: 1, score: value };
            }
        }
        
        return { zone: 'miss', value: 0, multiplier: 1, score: 0 };
    }

    async calibrate() {
        console.log('Starting camera auto-calibration (simulation)...');
        
        // Simulate calibration delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        console.log('Auto-calibration complete (simulation)');
        return true;
    }

    getFrame() {
        return null; // No actual frame in simulation mode
    }

    release() {
        this.stopDetection();
        console.log('Camera released (simulation)');
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = DartboardCamera;