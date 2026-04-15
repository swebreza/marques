import os
from werkzeug.utils import secure_filename
from config import Config

def allowed_file(filename):
    """Check if the file extension is allowed."""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in Config.ALLOWED_EXTENSIONS

def validate_file(file):
    """Validate uploaded file.
    
    Args:
        file: FileStorage object from Flask request
        
    Returns:
        tuple: (is_valid: bool, error_message: str or None)
    """
    if not file:
        return False, "No file provided"
    
    if file.filename == '':
        return False, "No file selected"
    
    if not allowed_file(file.filename):
        return False, f"File type not allowed. Allowed types: {', '.join(Config.ALLOWED_EXTENSIONS)}"
    
    # Check file size
    file.seek(0, os.SEEK_END)
    file_size = file.tell()
    file.seek(0)  # Reset file pointer
    
    if file_size > Config.MAX_FILE_SIZE_BYTES:
        return False, f"File size exceeds maximum allowed size of {Config.MAX_FILE_SIZE_MB}MB"
    
    if file_size == 0:
        return False, "File is empty"
    
    return True, None

def get_secure_filename(filename):
    """Get a secure version of the filename."""
    return secure_filename(filename)


