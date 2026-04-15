import os
import uuid
import logging
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.exceptions import RequestEntityTooLarge

from config import Config
from services.video_processor import VideoProcessor
from services.transcription import TranscriptionService
from services.gemini_service import GeminiService
from utils.validators import validate_file, get_secure_filename
from utils.resume_parser import extract_resume_text, clean_resume_text

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = Config.MAX_FILE_SIZE_BYTES
# Enable CORS with specific origins for Next.js
CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:3000", "http://127.0.0.1:3000"],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"]
    }
})

# Ensure temp directory exists
Config.ensure_temp_dir()

# Initialize services
video_processor = VideoProcessor(temp_dir=Config.TEMP_DIR)
transcription_service = TranscriptionService(model_size=Config.WHISPER_MODEL)
gemini_service = None  # Initialize lazily when needed

# Note: send_to_nextjs_backend function removed - Next.js calls Flask directly via API route

@app.route('/api/transcribe', methods=['POST'])
def transcribe_video():
    """Main endpoint for video transcription.
    
    Request:
        - video: video file (multipart/form-data, required)
        - user_id: string (optional, defaults to "anonymous")
        
    Response:
        - Success (200): Transcription data
        - Error (400/500): Error message
    """
    video_path = None
    audio_path = None
    
    try:
        # Check if video file is present
        if 'video' not in request.files:
            return jsonify({'error': 'No video file provided'}), 400
        
        video_file = request.files['video']
        user_id = request.form.get('user_id', 'anonymous')
        
        # Validate file
        is_valid, error_msg = validate_file(video_file)
        if not is_valid:
            return jsonify({'error': error_msg}), 400
        
        # Generate unique video ID
        video_id = str(uuid.uuid4())
        logger.info(f"Processing video: {video_id} for user: {user_id}")
        
        # Save uploaded video temporarily
        filename = get_secure_filename(video_file.filename)
        video_path = os.path.join(Config.TEMP_DIR, f"{video_id}_{filename}")
        video_file.save(video_path)
        logger.info(f"Video saved to: {video_path}")
        
        # Extract audio from video
        try:
            audio_path, duration_seconds = video_processor.extract_audio(video_path)
        except Exception as e:
            logger.error(f"Video processing error: {e}")
            return jsonify({'error': f'Video processing failed: {str(e)}'}), 500
        
        # Transcribe audio
        try:
            transcription_result = transcription_service.transcribe(audio_path)
        except Exception as e:
            logger.error(f"Transcription error: {e}")
            return jsonify({'error': f'Transcription failed: {str(e)}'}), 500
        
        # Format response data according to schema
        transcription_data = {
            'video_id': video_id,
            'user_id': user_id,
            'timestamp': datetime.utcnow().isoformat() + 'Z',
            'duration_seconds': round(duration_seconds, 2),
            'transcription_text': transcription_result['text'],
            'language_code': transcription_result['language'],
            'word_timestamps': transcription_result['word_timestamps']
        }
        
        # Return transcription data directly to client (Next.js)
        return jsonify(transcription_data), 200
        
    except RequestEntityTooLarge:
        return jsonify({
            'error': f'File size exceeds maximum allowed size of {Config.MAX_FILE_SIZE_MB}MB'
        }), 413
        
    except Exception as e:
        logger.error(f"Unexpected error: {e}", exc_info=True)
        return jsonify({'error': f'Internal server error: {str(e)}'}), 500
        
    finally:
        # Clean up temporary files
        video_processor.cleanup(video_path, audio_path)

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    return jsonify({
        'status': 'healthy',
        'service': 'video-transcription-api',
        'whisper_model': Config.WHISPER_MODEL
    }), 200

@app.route('/api/generate-questions', methods=['POST'])
def generate_questions():
    """Generate interview questions for a role.
    
    Request:
        - role: string (required) - Job role/title
        - resume_text: string (optional) - Resume text for context
        
    Response:
        - Success (200): List of questions
        - Error (400/500): Error message
    """
    global gemini_service
    
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No JSON data provided'}), 400
        
        role = data.get('role', '').strip()
        if not role:
            return jsonify({'error': 'Role is required'}), 400
        
        experience_level = data.get('experience_level', 'mid').strip() or 'mid'
        resume_text = data.get('resume_text', '').strip()
        
        # Initialize Gemini service if not already done
        if gemini_service is None:
            try:
                gemini_service = GeminiService()
            except ValueError as e:
                logger.error(f"Gemini service initialization failed: {e}")
                return jsonify({'error': f'Gemini service error: {str(e)}'}), 500
            except Exception as e:
                logger.error(f"Unexpected error initializing Gemini: {e}", exc_info=True)
                return jsonify({'error': f'Failed to initialize Gemini service: {str(e)}'}), 500
        
        # Generate questions
        try:
            questions = gemini_service.generate_questions(role, experience_level, resume_text)
        except RuntimeError as e:
            logger.error(f"Question generation failed: {e}")
            return jsonify({'error': str(e)}), 500
        
        return jsonify({'questions': questions}), 200
        
    except Exception as e:
        logger.error(f"Error generating questions: {e}", exc_info=True)
        error_message = str(e)
        # Don't expose internal details, but provide helpful message
        if 'GEMINI_API_KEY' in error_message:
            return jsonify({'error': 'Gemini API key not configured. Please set GEMINI_API_KEY environment variable.'}), 500
        return jsonify({'error': f'Failed to generate questions: {error_message}'}), 500

@app.route('/api/evaluate', methods=['POST'])
def evaluate_candidate():
    """Evaluate candidate based on resume and interview responses.
    
    Request:
        - role: string (required)
        - resume_text: string (required)
        - questions: list (required) - List of question objects
        - transcriptions: list (required) - List of transcription objects
        
    Response:
        - Success (200): Evaluation results
        - Error (400/500): Error message
    """
    global gemini_service
    
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No JSON data provided'}), 400
        
        role = data.get('role', '').strip()
        resume_text = data.get('resume_text', '').strip()
        questions = data.get('questions', [])
        transcriptions = data.get('transcriptions', [])
        
        # Validate required fields
        if not role:
            return jsonify({'error': 'Role is required'}), 400
        if not resume_text:
            return jsonify({'error': 'Resume text is required'}), 400
        if not questions or len(questions) != 3:
            return jsonify({'error': 'Exactly 3 questions are required'}), 400
        if not transcriptions or len(transcriptions) != 3:
            return jsonify({'error': 'Exactly 3 transcriptions are required'}), 400
        
        # Initialize Gemini service if not already done
        if gemini_service is None:
            try:
                gemini_service = GeminiService()
            except ValueError as e:
                return jsonify({'error': str(e)}), 500
        
        # Evaluate candidate
        evaluation = gemini_service.evaluate_candidate(
            role=role,
            resume_text=resume_text,
            questions=questions,
            transcriptions=transcriptions
        )
        
        return jsonify(evaluation), 200
        
    except Exception as e:
        logger.error(f"Error evaluating candidate: {e}", exc_info=True)
        return jsonify({'error': f'Failed to evaluate candidate: {str(e)}'}), 500

@app.route('/api/parse-resume', methods=['POST'])
def parse_resume():
    """Extract text from uploaded resume file.
    
    Request:
        - resume: file (multipart/form-data, required) - PDF or DOCX file
        
    Response:
        - Success (200): Extracted resume text
        - Error (400/500): Error message
    """
    resume_path = None
    
    try:
        if 'resume' not in request.files:
            return jsonify({'error': 'No resume file provided'}), 400
        
        resume_file = request.files['resume']
        if resume_file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # Validate file extension
        filename = resume_file.filename.lower()
        file_ext = os.path.splitext(filename)[1][1:]  # Remove the dot
        
        if file_ext not in Config.ALLOWED_RESUME_EXTENSIONS:
            return jsonify({
                'error': f'Invalid file type. Allowed: {", ".join(Config.ALLOWED_RESUME_EXTENSIONS)}'
            }), 400
        
        # Check file size
        resume_file.seek(0, os.SEEK_END)
        file_size = resume_file.tell()
        resume_file.seek(0)
        
        if file_size > Config.MAX_RESUME_SIZE_BYTES:
            return jsonify({
                'error': f'File size exceeds maximum allowed size of {Config.MAX_RESUME_SIZE_MB}MB'
            }), 413
        
        if file_size == 0:
            return jsonify({'error': 'File is empty'}), 400
        
        # Save file temporarily
        filename = get_secure_filename(resume_file.filename)
        resume_path = os.path.join(Config.TEMP_DIR, f"resume_{uuid.uuid4()}_{filename}")
        resume_file.save(resume_path)
        
        # Extract text
        try:
            text = extract_resume_text(resume_path)
            cleaned_text = clean_resume_text(text)
            
            return jsonify({
                'resume_text': cleaned_text,
                'file_name': resume_file.filename
            }), 200
            
        except Exception as e:
            logger.error(f"Error parsing resume: {e}")
            return jsonify({'error': f'Failed to parse resume: {str(e)}'}), 500
        
    except RequestEntityTooLarge:
        return jsonify({
            'error': f'File size exceeds maximum allowed size of {Config.MAX_RESUME_SIZE_MB}MB'
        }), 413
        
    except Exception as e:
        logger.error(f"Unexpected error parsing resume: {e}", exc_info=True)
        return jsonify({'error': f'Internal server error: {str(e)}'}), 500
        
    finally:
        # Clean up temporary file
        if resume_path and os.path.exists(resume_path):
            try:
                os.remove(resume_path)
            except Exception as e:
                logger.warning(f"Failed to cleanup resume file: {e}")

@app.errorhandler(413)
def request_entity_too_large(error):
    """Handle file too large error."""
    return jsonify({
        'error': f'File size exceeds maximum allowed size of {Config.MAX_FILE_SIZE_MB}MB'
    }), 413

if __name__ == '__main__':
    logger.info("Starting Flask application...")
    logger.info(f"Whisper model: {Config.WHISPER_MODEL}")
    logger.info(f"Next.js backend URL: {Config.NEXTJS_API_URL}")
    logger.info(f"Temp directory: {Config.TEMP_DIR}")
    logger.info(f"Max file size: {Config.MAX_FILE_SIZE_MB}MB")
    
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=Config.DEBUG
    )


