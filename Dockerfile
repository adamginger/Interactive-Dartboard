FROM node:18-alpine

# Install system dependencies for OpenCV and camera access
RUN apk add --no-cache \
    build-base \
    cmake \
    pkgconfig \
    opencv-dev \
    libusb-dev \
    v4l-utils

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 8080

# Create data directory for persistent storage
RUN mkdir -p /app/data

CMD ["npm", "start"]