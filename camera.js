// Camera integration for dart detection
const cv = require('@u4/opencv4nodejs');
const EventEmitter = require('events');

class DartboardCamera extends EventEmitter {
    constructor() {
        super();
        this.camera = null;
        this.isRunning = false;
        this.settings = {
            brightness: 0,
            contrast: 0,
            zoom: 1.0,
            detectionZones: []
        };
        this.previousFrame = null;
        this.dartDetectionThreshold = 30;
    }

    async initialize(deviceId = 0) {
        try {
            this.camera = new cv.VideoCapture(deviceId);
            
            if (!this.camera.isOpened()) {
                throw new Error('Camera could not be opened');
            }
            
            // Set camera properties
            this.camera.set(cv.CAP_PROP_FRAME_WIDTH, 1920);
            this.camera.set(cv.CAP_PROP_FRAME_HEIGHT, 1080);
            this.camera.set(cv.CAP_PROP_FPS, 30);
            
            console.log('Camera initialized successfully');
            return true;
        } catch (error) {
            console.error('Camera initialization failed:', error.message);
            return false;
        }
    }

    startDetection() {
        if (!this.camera || this.isRunning) {
            return false;
        }

        this.isRunning = true;
        this.detectionLoop();
        console.log('Dart detection started');
        return true;
    }

    stopDetection() {
        this.isRunning = false;
        console.log('Dart detection stopped');
    }

    async detectionLoop() {
        while (this.isRunning) {
            try {
                const frame = this.camera.read();
                
                if (!frame.empty) {
                    await this.processFrame(frame);
                }
                
                // Small delay to prevent overwhelming the CPU
                await this.sleep(33); // ~30 FPS
            } catch (error) {
                console.error('Error in detection loop:', error);
                await this.sleep(100);
            }
        }
    }

    async processFrame(currentFrame) {
        // Apply camera settings
        let processedFrame = this.applyCameraSettings(currentFrame);
        
        if (this.previousFrame) {
            // Detect motion/changes between frames
            const motionDetected = await this.detectMotion(this.previousFrame, processedFrame);
            
            if (motionDetected) {
                const dartPosition = await this.detectDartPosition(processedFrame);
                
                if (dartPosition) {
                    this.emit('dart-detected', {
                        x: dartPosition.x,
                        y: dartPosition.y,
                        confidence: dartPosition.confidence,
                        timestamp: Date.now()
                    });
                }
            }
        }
        
        this.previousFrame = processedFrame.clone();
    }

    applyCameraSettings(frame) {
        let processed = frame.clone();
        
        // Apply brightness
        if (this.settings.brightness !== 0) {
            processed = processed.addScalar(new cv.Scalar(
                this.settings.brightness,
                this.settings.brightness,
                this.settings.brightness
            ));
        }
        
        // Apply contrast
        if (this.settings.contrast !== 0) {
            const alpha = 1 + (this.settings.contrast / 100);
            processed = processed.mulScalar(alpha);
        }
        
        // Apply zoom (crop and resize)
        if (this.settings.zoom !== 1.0) {
            const { height, width } = processed.sizes;
            const cropSize = Math.min(height, width) / this.settings.zoom;
            const cropX = (width - cropSize) / 2;
            const cropY = (height - cropSize) / 2;
            
            const roi = new cv.Rect(cropX, cropY, cropSize, cropSize);
            processed = processed.getRegion(roi);
            processed = processed.resize(height, width);
        }
        
        return processed;
    }

    async detectMotion(prevFrame, currentFrame) {
        // Convert to grayscale for motion detection
        const prevGray = prevFrame.bgrToGray();
        const currentGray = currentFrame.bgrToGray();
        
        // Calculate absolute difference
        const diff = prevGray.absdiff(currentGray);
        
        // Apply Gaussian blur to reduce noise
        const blurred = diff.gaussianBlur(new cv.Size(5, 5), 0);
        
        // Threshold to binary image
        const threshold = blurred.threshold(this.dartDetectionThreshold, 255, cv.THRESH_BINARY);
        
        // Count non-zero pixels
        const motionPixels = cv.countNonZero(threshold);
        
        // If significant motion detected
        return motionPixels > 1000; // Adjustable threshold
    }

    async detectDartPosition(frame) {
        // Convert to HSV for better color detection
        const hsv = frame.cvtColor(cv.COLOR_BGR2HSV);
        
        // Define range for dart colors (adjust based on dart colors)
        const lowerBound = new cv.Vec3(0, 0, 0);
        const upperBound = new cv.Vec3(180, 255, 100);
        
        // Create mask
        const mask = hsv.inRange(lowerBound, upperBound);
        
        // Find contours
        const contours = mask.findContours(cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
        
        if (contours.length > 0) {
            // Find the largest contour (most likely to be a dart)
            let largestContour = contours[0];
            let largestArea = cv.contourArea(largestContour);
            
            for (let i = 1; i < contours.length; i++) {
                const area = cv.contourArea(contours[i]);
                if (area > largestArea) {
                    largestArea = area;
                    largestContour = contours[i];
                }
            }
            
            // Get centroid of largest contour
            const moments = cv.moments(largestContour);
            if (moments.m00 !== 0) {
                const centroidX = moments.m10 / moments.m00;
                const centroidY = moments.m01 / moments.m00;
                
                return {
                    x: Math.round(centroidX),
                    y: Math.round(centroidY),
                    confidence: Math.min(largestArea / 1000, 1.0)
                };
            }
        }
        
        return null;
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
        
        return { zone: 'miss', value: 0, multiplier: 1, score: 0 };
    }

    async calibrate() {
        console.log('Starting camera auto-calibration...');
        
        // Auto-adjust brightness and contrast
        if (this.camera && this.isRunning) {
            const frame = this.camera.read();
            if (!frame.empty) {
                const gray = frame.bgrToGray();
                const meanBrightness = cv.mean(gray).w;
                
                // Adjust settings based on mean brightness
                if (meanBrightness < 100) {
                    this.settings.brightness = Math.min(50, this.settings.brightness + 20);
                } else if (meanBrightness > 200) {
                    this.settings.brightness = Math.max(-50, this.settings.brightness - 20);
                }
                
                console.log('Auto-calibration complete. New brightness:', this.settings.brightness);
                return true;
            }
        }
        
        return false;
    }

    getFrame() {
        if (this.camera) {
            return this.camera.read();
        }
        return null;
    }

    release() {
        this.stopDetection();
        if (this.camera) {
            this.camera.release();
            this.camera = null;
        }
        console.log('Camera released');
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = DartboardCamera;