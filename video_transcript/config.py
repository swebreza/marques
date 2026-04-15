import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    """Configuration management for the Flask application."""
    
    # Next.js backend URL
    NEXTJS_API_URL = os.getenv('NEXTJS_API_URL', 'http://localhost:3000/api/transcriptions')
    
    # Whisper model configuration
    WHISPER_MODEL = os.getenv('WHISPER_MODEL', 'base')
    
    # File upload configuration
    MAX_FILE_SIZE_MB = int(os.getenv('MAX_FILE_SIZE_MB', '500'))
    MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024
    
    # Temporary file storage
    # Handle empty string case - if TEMP_DIR is empty or not set, use default
    _temp_dir = os.getenv('TEMP_DIR', '').strip()
    TEMP_DIR = _temp_dir if _temp_dir else os.path.join(os.getcwd(), 'temp')
    
    # Flask configuration
    FLASK_ENV = os.getenv('FLASK_ENV', 'development')
    DEBUG = FLASK_ENV == 'development'
    
    # Allowed video file extensions
    ALLOWED_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'webm', 'flv', 'wmv', 'm4v'}
    
    # Gemini API configuration
    GEMINI_API_KEY = os.getenv('GEMINI_API_KEY', '')
    # Default will be auto-detected from available models, but you can override
    GEMINI_MODEL = os.getenv('GEMINI_MODEL', '')  # Empty = auto-detect
    
    # Resume file configuration
    MAX_RESUME_SIZE_MB = int(os.getenv('MAX_RESUME_SIZE_MB', '10'))
    MAX_RESUME_SIZE_BYTES = MAX_RESUME_SIZE_MB * 1024 * 1024
    ALLOWED_RESUME_EXTENSIONS = {'pdf', 'docx', 'doc'}
    
    @staticmethod
    def ensure_temp_dir():
        """Ensure the temporary directory exists."""
        os.makedirs(Config.TEMP_DIR, exist_ok=True)
        return Config.TEMP_DIR