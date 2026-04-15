import json
import logging
import google.generativeai as genai
from config import Config

logger = logging.getLogger(__name__)

class GeminiService:
    """Service for interacting with Google Gemini AI."""
    
    def __init__(self):
        """Initialize Gemini service with API key."""
        if not Config.GEMINI_API_KEY:
            raise ValueError("GEMINI_API_KEY not set in environment variables")
        
        genai.configure(api_key=Config.GEMINI_API_KEY)
        
        # First, get list of available models
        available_models_full = []
        available_models_short = []
        
        try:
            for model in genai.list_models():
                if 'generateContent' in model.supported_generation_methods:
                    full_name = model.name  # e.g., "models/gemini-pro"
                    short_name = model.name.split('/')[-1] if '/' in model.name else model.name  # e.g., "gemini-pro"
                    available_models_full.append(full_name)
                    available_models_short.append(short_name)
            
            logger.info(f"Available Gemini models (full): {available_models_full}")
            logger.info(f"Available Gemini models (short): {available_models_short}")
            
        except Exception as e:
            logger.warning(f"Could not list models: {e}. Will try common model names.")
            available_models_full = []
            available_models_short = []
        
        # Build list of models to try
        # Try both full path and short name for each model
        models_to_try = []
        
        # Add configured model in both formats (if specified)
        if Config.GEMINI_MODEL and Config.GEMINI_MODEL.strip():
            configured_model = Config.GEMINI_MODEL.strip()
            models_to_try.append(configured_model)
            if not configured_model.startswith('models/'):
                models_to_try.append(f"models/{configured_model}")
            elif configured_model.startswith('models/'):
                # Also try without prefix
                models_to_try.append(configured_model.replace('models/', ''))
        
        # Add available models (try both formats)
        for full_name, short_name in zip(available_models_full, available_models_short):
            if full_name not in models_to_try:
                models_to_try.append(full_name)
            if short_name not in models_to_try and short_name != full_name:
                models_to_try.append(short_name)
        
        # Add common fallback models
        fallback_models = [
            'gemini-3-pro-preview',
            'gemini-3-flash-preview', 
            'gemini-1.5-flash',
            'gemini-1.5-pro',
            'gemini-pro',
            'models/gemini-3-pro-preview',
            'models/gemini-3-flash-preview',
            'models/gemini-1.5-flash',
            'models/gemini-1.5-pro',
            'models/gemini-pro',
        ]
        
        for model_name in fallback_models:
            if model_name not in models_to_try:
                models_to_try.append(model_name)
        
        # Try each model until one works
        last_error = None
        for model_name in models_to_try:
            try:
                test_model = genai.GenerativeModel(model_name)
                # Test with a minimal prompt to verify it actually works
                try:
                    test_response = test_model.generate_content(
                        "Say hello",
                        generation_config={"max_output_tokens": 5}
                    )
                    # If we get here, the model works
                    self.model = test_model
                    self.model_name = model_name
                    logger.info(f"✓ Gemini service initialized successfully with model: {model_name}")
                    return
                except Exception as test_error:
                    logger.debug(f"Model {model_name} initialized but test failed: {test_error}")
                    last_error = test_error
                    continue
            except Exception as e:
                logger.debug(f"Failed to initialize model {model_name}: {e}")
                last_error = e
                continue
        
        # If we get here, no model worked
        error_msg = f"Could not initialize any Gemini model. Last error: {last_error}"
        if available_models_full:
            error_msg += f"\nAvailable models were: {available_models_full}"
        raise RuntimeError(error_msg)
    
    def generate_questions(self, role: str, experience_level: str = "mid", resume_text: str = "") -> list:
        """Generate 3 interview questions for a specific role.
        
        Args:
            role: Job role/title
            experience_level: Experience level (entry, mid, senior, lead, executive)
            resume_text: Optional resume text for context
            
        Returns:
            list: List of question dictionaries with 'number' and 'text' keys
        """
        try:
            # Map experience levels to descriptions
            experience_descriptions = {
                'entry': 'entry-level (0-2 years)',
                'mid': 'mid-level (2-5 years)',
                'senior': 'senior-level (5-8 years)',
                'lead': 'lead/principal level (8+ years)',
                'executive': 'executive/leadership level'
            }
            exp_desc = experience_descriptions.get(experience_level, 'mid-level')
            
            prompt = f"""You are an expert interviewer. Generate 3 interview questions for a {role} position at {exp_desc} experience level.

The questions should:
- Be appropriate for {exp_desc} candidates
- Be relevant to the role and test role-specific knowledge
- Test technical knowledge and problem-solving abilities appropriate for this level
- Assess communication skills and clarity of thought
- Be answerable in 2-3 minutes each
- Be professional and appropriate for a job interview
- Match the complexity expected for {exp_desc} professionals

{f"Here is the candidate's resume for context:\n{resume_text[:1000]}\n" if resume_text else ""}

Return ONLY a valid JSON object in this exact format (no markdown, no code blocks):
{{
  "questions": [
    {{"number": 1, "text": "Question 1 text here"}},
    {{"number": 2, "text": "Question 2 text here"}},
    {{"number": 3, "text": "Question 3 text here"}}
  ]
}}"""

            # Generate content with the initialized model
            response = self.model.generate_content(prompt)
            response_text = response.text.strip()
            
            # Remove markdown code blocks if present
            if response_text.startswith('```json'):
                response_text = response_text[7:]
            if response_text.startswith('```'):
                response_text = response_text[3:]
            if response_text.endswith('```'):
                response_text = response_text[:-3]
            response_text = response_text.strip()
            
            # Parse JSON response
            data = json.loads(response_text)
            questions = data.get('questions', [])
            
            if len(questions) != 3:
                logger.warning(f"Expected 3 questions, got {len(questions)}")
            
            logger.info(f"Generated {len(questions)} questions for role: {role}")
            return questions
            
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse Gemini response as JSON: {e}")
            logger.error(f"Response text: {response_text}")
            raise RuntimeError(f"Failed to parse questions from Gemini response: {str(e)}")
        except Exception as e:
            logger.error(f"Error generating questions: {e}", exc_info=True)
            error_msg = str(e)
            # Provide more helpful error messages
            if 'API key' in error_msg or 'authentication' in error_msg.lower():
                raise RuntimeError("Invalid or missing Gemini API key. Please check your GEMINI_API_KEY environment variable.")
            elif 'model' in error_msg.lower() and 'not found' in error_msg.lower():
                raise RuntimeError(f"Gemini model not available. Please check your GEMINI_MODEL setting. Error: {error_msg}")
            else:
                raise RuntimeError(f"Failed to generate questions: {error_msg}")
    
    def evaluate_candidate(
        self,
        role: str,
        resume_text: str,
        questions: list,
        transcriptions: list
    ) -> dict:
        """Evaluate candidate based on resume and interview responses.
        
        Args:
            role: Job role being applied for
            resume_text: Extracted resume text
            questions: List of question dictionaries with 'number' and 'text'
            transcriptions: List of transcription dictionaries with 'text' and 'question_number'
            
        Returns:
            dict: Evaluation results with fit_score, recommendation, strengths, weaknesses, etc.
        """
        try:
            # Build interview responses text
            interview_responses = ""
            for i, transcription in enumerate(transcriptions, 1):
                question_text = next((q['text'] for q in questions if q['number'] == i), f"Question {i}")
                answer_text = transcription.get('text', transcription.get('transcription_text', ''))
                interview_responses += f"Question {i}: {question_text}\nAnswer {i}: {answer_text}\n\n"
            
            prompt = f"""You are an expert hiring manager evaluating a candidate for a {role} position.

CANDIDATE RESUME:
{resume_text}

INTERVIEW RESPONSES:
{interview_responses}

Evaluate the candidate comprehensively and provide:
1. Fit Score (0-100) - Overall suitability for the role
2. Overall Recommendation (Hire/Maybe/No Hire)
3. Strengths (3-5 specific points)
4. Weaknesses (3-5 specific points)
5. Technical Skills Assessment (detailed evaluation)
6. Communication Skills Assessment (detailed evaluation)
7. Detailed Analysis (comprehensive evaluation paragraph)
8. Score Breakdown by category:
   - Technical Skills (0-100)
   - Communication Skills (0-100)
   - Problem Solving (0-100)
   - Cultural Fit (0-100)

Return ONLY a valid JSON object in this exact format (no markdown, no code blocks):
{{
  "fit_score": 85,
  "recommendation": "Hire",
  "strengths": ["Strength 1", "Strength 2", "Strength 3"],
  "weaknesses": ["Weakness 1", "Weakness 2", "Weakness 3"],
  "technical_skills": "Detailed technical skills assessment...",
  "communication_skills": "Detailed communication skills assessment...",
  "detailed_analysis": "Comprehensive evaluation paragraph...",
  "score_breakdown": {{
    "technical_skills": 85,
    "communication_skills": 90,
    "problem_solving": 80,
    "cultural_fit": 85
  }}
}}"""

            # Generate content with the initialized model
            response = self.model.generate_content(prompt)
            response_text = response.text.strip()
            
            # Remove markdown code blocks if present
            if response_text.startswith('```json'):
                response_text = response_text[7:]
            if response_text.startswith('```'):
                response_text = response_text[3:]
            if response_text.endswith('```'):
                response_text = response_text[:-3]
            response_text = response_text.strip()
            
            # Parse JSON response
            evaluation = json.loads(response_text)
            
            logger.info(f"Evaluation completed. Fit score: {evaluation.get('fit_score', 'N/A')}")
            return evaluation
            
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse Gemini evaluation response as JSON: {e}")
            logger.error(f"Response text: {response_text}")
            raise RuntimeError("Failed to parse evaluation from Gemini response")
        except Exception as e:
            logger.error(f"Error evaluating candidate: {e}")
            raise RuntimeError(f"Failed to evaluate candidate: {str(e)}")

