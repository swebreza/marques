import os
import logging
from pathlib import Path

logger = logging.getLogger(__name__)

def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from PDF file.
    
    Args:
        file_path: Path to PDF file
        
    Returns:
        str: Extracted text content
    """
    try:
        import PyPDF2
        
        text = ""
        with open(file_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            for page in pdf_reader.pages:
                text += page.extract_text() + "\n"
        
        return text.strip()
    except Exception as e:
        logger.error(f"Error extracting text from PDF: {e}")
        raise RuntimeError(f"Failed to extract text from PDF: {str(e)}")

def extract_text_from_docx(file_path: str) -> str:
    """Extract text from DOCX file.
    
    Args:
        file_path: Path to DOCX file
        
    Returns:
        str: Extracted text content
    """
    try:
        from docx import Document
        
        doc = Document(file_path)
        text = "\n".join([paragraph.text for paragraph in doc.paragraphs])
        
        return text.strip()
    except Exception as e:
        logger.error(f"Error extracting text from DOCX: {e}")
        raise RuntimeError(f"Failed to extract text from DOCX: {str(e)}")

def extract_resume_text(file_path: str) -> str:
    """Extract text from resume file (PDF or DOCX).
    
    Args:
        file_path: Path to resume file
        
    Returns:
        str: Extracted text content
    """
    file_ext = Path(file_path).suffix.lower()
    
    if file_ext == '.pdf':
        return extract_text_from_pdf(file_path)
    elif file_ext in ['.docx', '.doc']:
        return extract_text_from_docx(file_path)
    else:
        raise ValueError(f"Unsupported file format: {file_ext}")

def clean_resume_text(text: str) -> str:
    """Clean and format extracted resume text.
    
    Args:
        text: Raw extracted text
        
    Returns:
        str: Cleaned text
    """
    # Remove excessive whitespace
    lines = [line.strip() for line in text.split('\n') if line.strip()]
    # Remove very short lines that are likely formatting artifacts
    cleaned_lines = [line for line in lines if len(line) > 2]
    return '\n'.join(cleaned_lines)

