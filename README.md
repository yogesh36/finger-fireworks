# Finger Fireworks

An interactive web app that uses AI-powered hand detection to count your fingers and launch fireworks in real-time. Show your fingers to the camera and watch the sky explode with color!

**[Live Demo](https://finger-fireworks.vercel.app)**

## Features

- **AI Hand Detection** - Uses Google's MediaPipe to detect hands and count fingers in real-time
- **Real-time Fireworks** - Launches exactly as many fireworks as fingers you show (up to 10 with both hands)
- **Sound Effects** - Explosion sounds when fireworks burst using Web Audio API
- **Netflix-style UI** - Premium dark theme with smooth animations
- **Responsive Design** - Works on desktop and mobile devices

## How It Works

1. Click "Start Experience" and allow camera access
2. Hold up your hand(s) in front of the camera
3. Show different numbers of fingers
4. Watch fireworks explode matching your finger count!

## Tech Stack

- **React** - UI framework
- **Vite** - Build tool
- **MediaPipe Hands** - AI hand detection
- **Web Audio API** - Sound effects
- **Vercel** - Deployment

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/yogesh36/finger-fireworks.git

# Navigate to the project
cd finger-fireworks

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build
```

## Deployment

This project is deployed on Vercel. To deploy your own:

```bash
npm install -g vercel
vercel
```

## How Finger Detection Works

The app uses MediaPipe's hand landmark detection to identify 21 key points on each hand. It then analyzes the relative positions of fingertips and knuckles to determine which fingers are extended:

- **Thumb**: Checks if thumb tip is extended outward from the palm
- **Other fingers**: Checks if fingertip is above the middle knuckle (finger extended)

## License

MIT

## Acknowledgments

- [MediaPipe](https://mediapipe.dev/) for the hand detection model
- Built with [Claude Code](https://claude.ai/code)
