import os
import subprocess
import tempfile
from pathlib import Path
import logging

logger = logging.getLogger(__name__)

class VideoProcessor:
    """Handles video processing using FFmpeg."""
    
    def __init__(self, temp_dir=None):
        """Initialize the video processor.
        
        Args:
            temp_dir: Directory for temporary files. If None, uses system temp.
        """
        self.temp_dir = temp_dir or tempfile.gettempdir()
        os.makedirs(self.temp_dir, exist_ok=True)
    
    def extract_audio(self, video_path, output_format='wav'):
        """Extract audio from video file using FFmpeg.
        
        Args:
            video_path: Path to the input video file
            output_format: Output audio format (wav, mp3, etc.)
            
        Returns:
            tuple: (audio_path: str, duration_seconds: float)
            
        Raises:
            RuntimeError: If FFmpeg fails to process the video
        """
        # Generate output audio file path
        video_name = Path(video_path).stem
        audio_path = os.path.join(
            self.temp_dir,
            f"{video_name}_audio.{output_format}"
        )
        
        try:
            # Extract audio using FFmpeg
            # -i: input file
            # -vn: disable video
            # -acodec: audio codec (pcm_s16le for WAV, libmp3lame for MP3)
            # -ar: sample rate (16000 is good for Whisper)
            # -ac: audio channels (1 for mono)
            if output_format == 'wav':
                codec = 'pcm_s16le'
            elif output_format == 'mp3':
                codec = 'libmp3lame'
            else:
                codec = 'pcm_s16le'  # Default to WAV codec
            
            ffmpeg_cmd = [
                'ffmpeg',
                '-i', video_path,
                '-vn',  # No video
                '-acodec', codec,
                '-ar', '16000',  # Sample rate
                '-ac', '1',  # Mono
                '-y',  # Overwrite output file
                audio_path
            ]
            
            logger.info(f"Running FFmpeg command: {' '.join(ffmpeg_cmd)}")
            
            # Run FFmpeg and capture output
            result = subprocess.run(
                ffmpeg_cmd,
                capture_output=True,
                text=True,
                check=False
            )
            
            if result.returncode != 0:
                error_msg = result.stderr or result.stdout
                raise RuntimeError(f"FFmpeg failed: {error_msg}")
            
            # Get video duration using ffprobe
            duration = self.get_video_duration(video_path)
            
            if not os.path.exists(audio_path):
                raise RuntimeError("FFmpeg did not create output audio file")
            
            logger.info(f"Audio extracted successfully: {audio_path}, duration: {duration}s")
            return audio_path, duration
            
        except subprocess.CalledProcessError as e:
            raise RuntimeError(f"FFmpeg subprocess error: {e.stderr}")
        except FileNotFoundError:
            raise RuntimeError("FFmpeg not found. Please install FFmpeg and ensure it's in your PATH.")
        except Exception as e:
            raise RuntimeError(f"Error extracting audio: {str(e)}")
    
    def get_video_duration(self, video_path):
        """Get video duration in seconds using ffprobe.
        
        Args:
            video_path: Path to the video file
            
        Returns:
            float: Duration in seconds
        """
        try:
            ffprobe_cmd = [
                'ffprobe',
                '-v', 'error',
                '-show_entries', 'format=duration',
                '-of', 'default=noprint_wrappers=1:nokey=1',
                video_path
            ]
            
            result = subprocess.run(
                ffprobe_cmd,
                capture_output=True,
                text=True,
                check=True
            )
            
            duration = float(result.stdout.strip())
            return duration
            
        except (subprocess.CalledProcessError, ValueError) as e:
            logger.warning(f"Could not get video duration: {e}. Using 0.0")
            return 0.0
    
    def cleanup(self, *file_paths):
        """Clean up temporary files.
        
        Args:
            *file_paths: Variable number of file paths to delete
        """
        for file_path in file_paths:
            try:
                if file_path and os.path.exists(file_path):
                    os.remove(file_path)
                    logger.info(f"Cleaned up file: {file_path}")
            except Exception as e:
                logger.warning(f"Failed to cleanup file {file_path}: {e}")


