# Flask Video Transcription API

A Flask-based REST API for transcribing video files locally using FFmpeg and Whisper. All processing happens on your machine - no third-party transcription services required.

## Features

- **Local Processing**: All transcription happens locally using open-source Whisper model
- **Word-level Timestamps**: Get precise timing information for each word
- **Multiple Video Formats**: Supports MP4, AVI, MOV, MKV, WebM, and more
- **Automatic Language Detection**: Whisper automatically detects the language
- **Next.js Integration**: Automatically sends transcription data to your Next.js backend

## Prerequisites

- Python 3.8 to 3.12 (Python 3.13 may have compatibility issues with some packages)
- UV package manager (install from https://github.com/astral-sh/uv)
- FFmpeg installed on your system
- Sufficient disk space for Whisper model (varies by model size)

## Installation

### 1. Install FFmpeg

**Windows:**
```bash
# Using Chocolatey
choco install ffmpeg

# Or download from https://ffmpeg.org/download.html
```

**Linux:**
```bash
sudo apt-get update
sudo apt-get install ffmpeg
# Or for RHEL/CentOS:
sudo yum install ffmpeg
```

**macOS:**
```bash
brew install ffmpeg
```

### 2. Install UV Package Manager

**Windows:**
```powershell
# Using PowerShell
irm https://astral.sh/uv/install.ps1 | iex
```

**Linux/macOS:**
```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Or install via pip:
```bash
pip install uv
```

### 3. Set Up Python Environment with UV

**Recommended: Install dependencies only (for Flask applications)**
```bash
# Create virtual environment and install dependencies
uv venv
uv pip install -r requirements.txt
```

**Alternative: Use uv sync (installs project as package)**
```bash
# If you want to use pyproject.toml
uv sync --no-install-project
```

**Note:** UV automatically manages the virtual environment. You don't need to manually activate it - UV handles this for you.

**Troubleshooting:** 
- For Flask applications, `uv pip install -r requirements.txt` is recommended
- If `uv sync` fails with build errors, use the `uv pip install` method above
- For `openai-whisper` issues, try Python 3.11 or 3.12 instead of 3.13

### 4. Configure Environment Variables

```bash
# Copy example environment file
cp .env.example .env

# Edit .env and set your configuration
# At minimum, set NEXTJS_API_URL to your Next.js backend endpoint
```

## Configuration

Edit `.env` file to configure:

- `NEXTJS_API_URL`: Your Next.js backend API endpoint URL
- `WHISPER_MODEL`: Model size (tiny/base/small/medium/large)
- `MAX_FILE_SIZE_MB`: Maximum upload size in megabytes
- `TEMP_DIR`: Directory for temporary files (optional)
- `FLASK_ENV`: Development or production mode

## Usage

### Start the Server

**Using UV:**
```bash
uv run python app.py
```

**Or activate the environment and run:**
```bash
# Activate UV's virtual environment
source .venv/bin/activate  # Linux/macOS
# or
.venv\Scripts\activate     # Windows

python app.py
```

The server will start on `http://localhost:5000`

### API Endpoint

**POST `/api/transcribe`**

Transcribe a video file.

**Request:**
- Method: `POST`
- Content-Type: `multipart/form-data`
- Parameters:
  - `video`: Video file (required)
  - `user_id`: User ID string (optional, defaults to "anonymous")

**Response (200 OK):**
```json
{
  "video_id": "uuid-string",
  "user_id": "user-id",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "duration_seconds": 120.5,
  "transcription_text": "Full transcription text here...",
  "language_code": "en",
  "word_timestamps": [
    {
      "word": "hello",
      "start": 0.0,
      "end": 0.5
    },
    {
      "word": "world",
      "start": 0.6,
      "end": 1.0
    }
  ]
}
```

**Error Responses:**
- `400 Bad Request`: Invalid file or missing video
- `413 Payload Too Large`: File exceeds size limit
- `500 Internal Server Error`: Processing error

### Example cURL Request

```bash
curl -X POST http://localhost:5000/api/transcribe \
  -F "video=@path/to/video.mp4" \
  -F "user_id=user123"
```

### Example Python Request

```python
import requests

url = "http://localhost:5000/api/transcribe"
files = {'video': open('video.mp4', 'rb')}
data = {'user_id': 'user123'}

response = requests.post(url, files=files, data=data)
print(response.json())
```

### Health Check

**GET `/health`**

Check if the service is running.

```bash
curl http://localhost:5000/health
```

## Whisper Model Sizes

Choose the model size based on your needs:

- **tiny**: ~75MB, fastest, least accurate
- **base**: ~150MB, good balance (recommended for most use cases)
- **small**: ~500MB, better accuracy
- **medium**: ~750MB, high accuracy
- **large**: ~1.5GB, best accuracy, slowest

The model downloads automatically on first use.

## Supported Video Formats

- MP4
- AVI
- MOV
- MKV
- WebM
- FLV
- WMV
- M4V

## Architecture

1. **Video Upload**: Client uploads video file via POST request
2. **Audio Extraction**: FFmpeg extracts audio stream from video
3. **Transcription**: Whisper model transcribes audio with word-level timestamps
4. **Data Formatting**: Results formatted according to JSON schema
5. **Backend Transmission**: Data sent to Next.js backend (if configured)

## Troubleshooting

### FFmpeg Not Found

Ensure FFmpeg is installed and available in your PATH:
```bash
ffmpeg -version
```

### Out of Memory

If you encounter memory issues:
- Use a smaller Whisper model (tiny or base)
- Process shorter video files
- Increase system RAM

### Slow Transcription

- Use GPU acceleration (if available)
- Use a smaller model (tiny or base)
- Process shorter video segments

## License

This project uses open-source libraries:
- Flask (BSD License)
- OpenAI Whisper (MIT License)
- FFmpeg (LGPL/GPL)

## Notes

- All transcription processing happens **locally** - no external APIs or API keys required
- The only external network call is sending transcription data to your Next.js backend
- Temporary files are automatically cleaned up after processing
- First transcription may be slower as the Whisper model downloads

