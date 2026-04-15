# Video Transcription App - Next.js Frontend

A modern Next.js application for recording videos and getting instant transcriptions with word-level timestamps.

## Features

- 🎥 **Browser-based Video Recording**: Record videos directly in the browser using your webcam and microphone
- 📝 **AI Transcription**: Automatic transcription using OpenAI Whisper (local processing)
- ⏱️ **Word-Level Timestamps**: Precise timing information for each word
- 🎨 **Modern UI**: Clean, responsive interface built with Tailwind CSS
- 🔄 **Real-time Progress**: Upload and processing progress indicators

## Prerequisites

- Node.js 18+ and npm
- Flask backend running on `http://localhost:5000` (see `../video_transcript/README.md`)

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env.local` file in the `root` directory:
   ```env
   NEXT_PUBLIC_FLASK_API_URL=http://localhost:5000
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

1. Click "Start Recording" to begin recording a video
2. Grant camera and microphone permissions when prompted
3. Click "Stop Recording" when finished
4. Click "Upload & Transcribe" to process the video
5. View the transcription results with word-level timestamps

## Project Structure

```
root/
├── app/
│   ├── api/
│   │   └── transcribe/
│   │       └── route.ts          # Next.js API route (proxies to Flask)
│   ├── components/
│   │   ├── VideoRecorder.tsx     # Video recording component
│   │   ├── VideoUpload.tsx       # Upload and processing component
│   │   ├── TranscriptionView.tsx # Transcription display
│   │   └── WordTimeline.tsx      # Word-level timeline
│   ├── page.tsx                   # Main page
│   └── layout.tsx                 # Root layout
├── lib/
│   └── api.ts                     # API client functions
└── types/
    └── transcription.ts          # TypeScript types
```

## API Integration

The app communicates with the Flask backend through:
- **Next.js API Route**: `/api/transcribe` (proxies to Flask)
- **Flask Endpoint**: `http://localhost:5000/api/transcribe`

## Browser Compatibility

- Chrome/Edge: Full support
- Firefox: Full support
- Safari: Full support (may require HTTPS for camera access)
- Mobile browsers: Supported

## Troubleshooting

### Camera Not Working
- Ensure you've granted camera/microphone permissions
- Check if your browser supports MediaRecorder API
- Try using HTTPS (required by some browsers)

### Upload Fails
- Verify Flask backend is running on port 5000
- Check `NEXT_PUBLIC_FLASK_API_URL` in `.env.local`
- Check browser console for errors

### CORS Errors
- Ensure Flask CORS is configured correctly
- Verify Flask is allowing requests from `http://localhost:3000`

## Development

```bash
# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

## Technologies

- **Next.js 16**: React framework
- **TypeScript**: Type safety
- **Tailwind CSS**: Styling
- **MediaRecorder API**: Browser video recording
- **Flask Backend**: Transcription processing
