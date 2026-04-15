import whisper
import logging
from typing import Dict, List, Any

logger = logging.getLogger(__name__)

class TranscriptionService:
    """Handles audio transcription using Whisper."""
    
    def __init__(self, model_size='base'):
        """Initialize the transcription service.
        
        Args:
            model_size: Whisper model size (tiny, base, small, medium, large)
        """
        self.model_size = model_size
        self.model = None
        logger.info(f"Initializing Whisper transcription service with model: {model_size}")
    
    def load_model(self):
        """Load the Whisper model. Downloads automatically if not present."""
        if self.model is None:
            try:
                logger.info(f"Loading Whisper model: {self.model_size}")
                self.model = whisper.load_model(self.model_size)
                logger.info("Whisper model loaded successfully")
            except Exception as e:
                logger.error(f"Failed to load Whisper model: {e}")
                raise RuntimeError(f"Failed to load Whisper model: {str(e)}")
        return self.model
    
    def transcribe(self, audio_path: str) -> Dict[str, Any]:
        """Transcribe audio file with word-level timestamps.
        
        Args:
            audio_path: Path to the audio file
            
        Returns:
            dict: Transcription result with:
                - text: Full transcription text
                - language: Detected language code
                - word_timestamps: List of word-level timestamps
                
        Raises:
            RuntimeError: If transcription fails
        """
        try:
            # Load model if not already loaded
            model = self.load_model()
            
            logger.info(f"Starting transcription of: {audio_path}")
            
            # Transcribe with word-level timestamps
            # word_timestamps=True enables word-level timing information
            result = model.transcribe(
                audio_path,
                word_timestamps=True,
                verbose=False
            )
            
            # Extract word-level timestamps
            word_timestamps = self._extract_word_timestamps(result)
            
            transcription_data = {
                'text': result['text'].strip(),
                'language': result['language'],
                'word_timestamps': word_timestamps
            }
            
            logger.info(f"Transcription completed. Language: {result['language']}, Words: {len(word_timestamps)}")
            return transcription_data
            
        except Exception as e:
            logger.error(f"Transcription failed: {e}")
            raise RuntimeError(f"Transcription failed: {str(e)}")
    
    def _extract_word_timestamps(self, whisper_result: Dict) -> List[Dict[str, float]]:
        """Extract word-level timestamps from Whisper result.
        
        Args:
            whisper_result: Result dictionary from Whisper model
            
        Returns:
            list: List of dictionaries with 'word', 'start', 'end' keys
        """
        word_timestamps = []
        
        # Whisper result contains segments, each with words
        segments = whisper_result.get('segments', [])
        
        for segment in segments:
            words = segment.get('words', [])
            for word_info in words:
                word_timestamps.append({
                    'word': word_info.get('word', '').strip(),
                    'start': round(word_info.get('start', 0.0), 3),
                    'end': round(word_info.get('end', 0.0), 3)
                })
        
        return word_timestamps


