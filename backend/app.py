import os
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import google.generativeai as genai

# Load environment variables
load_dotenv()
# Also check for .env in the parent directory (project root)
parent_env = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env')
if os.path.exists(parent_env):
    load_dotenv(dotenv_path=parent_env)

app = Flask(__name__)
CORS(app)

# Reload env variables on every request to dynamically pick up new API keys
@app.before_request
def reload_env():
    load_dotenv(override=True)
    parent_env = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env')
    if os.path.exists(parent_env):
        load_dotenv(dotenv_path=parent_env, override=True)

def safe_json_loads(text):
    import re
    if not isinstance(text, str) or not text.strip():
        raise json.JSONDecodeError("Empty response text", text or "", 0)

    text = text.strip()

    # Remove markdown formatting if present
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()

    if not text:
        raise json.JSONDecodeError("Empty JSON content after stripping fences", "", 0)

    try:
        return json.loads(text)
    except json.JSONDecodeError as je:
        # Try cleaning trailing commas or control chars
        # Remove trailing commas in objects and arrays
        cleaned = re.sub(r',\s*([\]}])', r'\1', text)
        # Remove control characters
        cleaned = re.sub(r'[\x00-\x1F\x7F]', '', cleaned)
        try:
            return json.loads(cleaned)
        except Exception:
            raise je


def extract_response_text(response):
    """Safely extract text from a Gemini response, surfacing blocked/empty candidates clearly."""
    try:
        text = response.text
    except ValueError as err:
        raise RuntimeError("AI response was blocked or returned no text candidates.") from err
    if not text or not text.strip():
        raise RuntimeError("AI model returned an empty response.")
    return text

def get_json_body():
    """Parse JSON request body safely and ensure it is a JSON object."""
    data = request.get_json(silent=True)
    if data is None:
        return None, (jsonify({"error": "Request body must be valid JSON."}), 400)
    if not isinstance(data, dict):
        return None, (jsonify({"error": "Request body must be a JSON object."}), 400)
    return data, None


def get_trimmed_str(data, key):
    """Return a trimmed string value when present and valid, else empty string."""
    val = data.get(key)
    return val.strip() if isinstance(val, str) else ""


def get_gemini_client():
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        return None
    genai.configure(api_key=key)
    return genai.GenerativeModel('gemini-2.5-flash')

@app.route('/api/config-status', methods=['GET'])
def config_status():
    has_key = bool(os.environ.get("GEMINI_API_KEY", "").strip())
    return jsonify({
        "status": "configured" if has_key else "missing_key",
        "message": "Gemini API Key is configured." if has_key else "Gemini API Key is missing. Please set it in your .env file."
    })

@app.route('/api/generate', methods=['POST'])
def generate():
    client = get_gemini_client()
    if not client:
        return jsonify({
            "error": "Gemini API key is not configured. Please set the GEMINI_API_KEY in your .env file."
        }), 400

    data, err_resp = get_json_body()
    if err_resp:
        return err_resp

    notes = get_trimmed_str(data, "notes")
    gen_type = get_trimmed_str(data, "type")

    if not notes:
        return jsonify({"error": "Input notes cannot be empty."}), 400

    if gen_type not in ["mindmap", "flashcards", "guide", "quiz", "all"]:
        return jsonify({"error": "Invalid generation type. Must be 'mindmap', 'flashcards', 'guide', 'quiz', or 'all'."}), 400

    # Build prompt based on generation type
    if gen_type == "all":
        prompt = f"""You are an expert academic assistant.
Analyze the provided study notes and generate a complete structured study package.

IMPORTANT CONTEXT FOR INPUT NOTES:
- If the input notes are extremely short, represent a topic request or search query (e.g., a command to generate notes on a subject like "CREATE A NOTES ON BIOTECHNOLOGY PRINCIPLE AND ITS APPLICATION"), or lack detailed content, first use your general academic knowledge to draft a comprehensive, detailed set of study notes on that subject internally, and then generate the study package from that drafted content.
- Ensure that the generated study package is complete, highly detailed, and accurate as if it was generated from extensive notes.

Return a JSON object containing exactly four keys: "mindmap", "guide", "flashcards", and "quiz".

The "mindmap" key must contain an object representing a hierarchical mind map:
- "nodes": an array of objects, each representing a concept, with:
  - "id": a unique string (e.g. "root", "n1", "n2")
  - "label": a short name of the concept (1-4 words)
  - "type": one of "root" (for the central theme), "topic" (main sub-concepts), "detail" (specific detail or term)
  - "description": a brief explanation of this concept (1-2 sentences)
- "edges": an array of objects representing connections, with:
  - "source": the id of the parent node
  - "target": the id of the child node

The "guide" key must contain an object representing a study guide:
- "summary": A concise overview or abstract of the notes (2-3 paragraphs)
- "keyConcepts": An array of objects, each with:
  - "concept": Name of the term or key concept
  - "definition": A formal definition
  - "explanation": An intuitive explanation or analogy
- "bulletPoints": An array of important takeaways or summary points
- "studyTips": An array of tips on how to remember this material

The "flashcards" key must contain an array of objects, each representing a flashcard:
- "id": a unique string (e.g. "fc1", "fc2", ...)
- "question": a clear, challenging study question
- "answer": the correct answer or explanation to the question

The "quiz" key must contain an array of objects, each representing a multiple-choice question:
- "id": a unique string (e.g. "q1", "q2", ...)
- "question": the quiz question
- "options": an array of 4 possible options (strings)
- "correctAnswer": the index (0, 1, 2, or 3) of the correct option in the options array
- "explanation": a detailed explanation of why the correct option is right

All nodes in the mindmap must connect together, starting from the root node. Generate between 5-8 flashcards and 4-6 quiz questions to keep the response compact and highly relevant.

Input notes:
{notes}"""

    elif gen_type == "mindmap":
        prompt = f"""Analyze the following study notes and generate a structured hierarchical mind map.
Return a JSON object containing exactly two keys: "nodes" and "edges".

IMPORTANT CONTEXT:
- If the input notes are extremely short, represent a topic request, or lack detailed content, first use your general academic knowledge to draft a comprehensive set of study notes on that subject internally, and then generate the mind map from it.

The "nodes" array should contain objects, each representing a concept, with:
- "id": a unique string (e.g. "root", "n1", "n2")
- "label": a short name of the concept (1-4 words)
- "type": one of "root" (for the central theme), "topic" (main sub-concepts), "detail" (specific detail or term)
- "description": a brief explanation of this concept (1-2 sentences)

The "edges" array should contain objects representing connections, with:
- "source": the id of the parent node
- "target": the id of the child node

Create a well-structured tree or network representing the structure of the input notes. Make sure all nodes are connected and start from the root node.

Input notes:
{notes}"""

    elif gen_type == "flashcards":
        prompt = f"""Based on the following study notes, generate a set of high-quality study flashcards.
Return a JSON array of objects. Each object represents a flashcard and must have:
- "id": a unique string (e.g. "fc1", "fc2", ...)
- "question": a clear, challenging study question
- "answer": the correct answer or explanation to the question

IMPORTANT CONTEXT:
- If the input notes are extremely short, represent a topic request, or lack detailed content, first use your general academic knowledge to draft a comprehensive set of study notes on that subject internally, and then generate the flashcards from it.

Generate between 8 to 15 cards covering the key facts, formulas, or concepts in the notes.

Input notes:
{notes}"""

    elif gen_type == "guide":
        prompt = f"""Create a structured Study Guide from the following notes.
Return a JSON object containing:
- "summary": A concise overview or abstract of the notes (2-3 paragraphs)
- "keyConcepts": An array of objects, each with:
  - "concept": Name of the term or key concept
  - "definition": A formal definition
  - "explanation": An intuitive explanation or analogy
- "bulletPoints": An array of important takeaways or summary points
- "studyTips": An array of tips on how to remember this material

IMPORTANT CONTEXT:
- If the input notes are extremely short, represent a topic request, or lack detailed content, first use your general academic knowledge to draft a comprehensive set of study notes on that subject internally, and then generate the study guide from it.

Input notes:
{notes}"""

    elif gen_type == "quiz":
        prompt = f"""Based on the following notes, generate a structured multiple-choice quiz.
Return a JSON array of objects. Each object must have:
- "id": a unique string (e.g. "q1", "q2", ...)
- "question": the quiz question
- "options": an array of 4 possible options (strings)
- "correctAnswer": the index (0, 1, 2, or 3) of the correct option in the options array
- "explanation": a detailed explanation of why the correct option is right and the others are wrong

IMPORTANT CONTEXT:
- If the input notes are extremely short, represent a topic request, or lack detailed content, first use your general academic knowledge to draft a comprehensive set of study notes on that subject internally, and then generate the quiz from it.

Generate between 5 to 10 questions covering various aspects of the material.

Input notes:
{notes}"""

    try:
        response = client.generate_content(
            prompt,
            generation_config={
                "response_mime_type": "application/json",
                "max_output_tokens": 8192
            }
        )
        raw_text = extract_response_text(response)
        # Load and validate json parsing
        result = safe_json_loads(raw_text)
        return jsonify(result)
    except json.JSONDecodeError as je:
        import traceback
        traceback.print_exc()
        return jsonify({
            "error": "Failed to parse API response as structured JSON.",
            "details": str(je),
            "raw": raw_text if 'raw_text' in locals() else ""
        }), 500
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@app.route('/api/chat', methods=['POST'])
def chat():
    client = get_gemini_client()
    if not client:
        return jsonify({
            "error": "Gemini API key is not configured. Please set the GEMINI_API_KEY in your .env file."
        }), 400

    data, err_resp = get_json_body()
    if err_resp:
        return err_resp

    notes = get_trimmed_str(data, "notes")
    messages = data.get("messages")

    if not notes:
        return jsonify({"error": "Context notes cannot be empty."}), 400

    if not isinstance(messages, list) or len(messages) == 0 or not all(isinstance(m, dict) for m in messages):
        return jsonify({"error": "Messages must be a non-empty list of message objects."}), 400

    user_prompt = get_trimmed_str(messages[-1], "content")
    if not user_prompt:
        return jsonify({"error": "Latest message content cannot be empty."}), 400

    # Build context
    system_instruction = f"""You are 'OmniStudy AI', an expert academic tutor.
You are helping a student study their uploaded notes.
Answer their questions accurately based on the notes provided below.
If the answer cannot be found or inferred from the notes, use your general academic knowledge to explain, but clearly distinguish what is in the notes and what is general background info.
Keep your answers clear, structured, readable, and use markdown formatting where helpful.

Context Notes:
{notes}"""

    # Format history as a text log or use Gemini chat API.
    # To keep it simple and robust, we can pass the system instruction as prompt context
    # alongside the chat history and the user's latest query.
    history_str = ""
    for msg in messages[:-1]:
        role = "Student" if msg.get("role") == "user" else "Tutor"
        content = msg.get("content", "")
        history_str += f"{role}: {content}\n\n"

    full_prompt = f"""{system_instruction}

---
Chat History:
{history_str}
Student: {user_prompt}
Tutor:"""

    try:
        response = client.generate_content(full_prompt)
        return jsonify({"reply": extract_response_text(response)})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

MAX_AUDIO_BYTES = 20 * 1024 * 1024
AUDIO_EXT_MIME_MAP = {
    ".wav": "audio/wav",
    ".mp3": "audio/mpeg",
    ".ogg": "audio/ogg",
    ".oga": "audio/ogg",
    ".webm": "audio/webm",
    ".m4a": "audio/mp4",
    ".mp4": "audio/mp4",
    ".aac": "audio/aac",
    ".flac": "audio/flac",
}


def resolve_audio_mime_type(filename, content_type):
    """Determine a valid audio MIME type from content_type or file extension."""
    raw_mime = (content_type or "").split(";")[0].strip().lower()
    if raw_mime.startswith("audio/"):
        return raw_mime
    ext = os.path.splitext((filename or "").strip().lower())[1]
    if ext in AUDIO_EXT_MIME_MAP:
        return AUDIO_EXT_MIME_MAP[ext]
    if raw_mime == "video/webm":
        return "audio/webm"
    return "audio/wav"


@app.route('/api/parse-pdf', methods=['POST'])
def parse_pdf():
    if 'file' not in request.files:
        return jsonify({"error": "No file part in the request."}), 400
    
    file = request.files['file']
    if not file.filename:
        return jsonify({"error": "No selected file."}), 400

    if not file.filename.lower().endswith('.pdf'):
        return jsonify({"error": "Only PDF files are supported."}), 400

    try:
        from pypdf import PdfReader
        from pypdf.errors import PdfReadError

        file.stream.seek(0, os.SEEK_END)
        file_size = file.stream.tell()
        file.stream.seek(0)
        if file_size == 0:
            return jsonify({"error": "Uploaded PDF file is empty."}), 400

        reader = PdfReader(file)
        if reader.is_encrypted:
            return jsonify({"error": "Encrypted PDFs are not supported. Please upload an unlocked PDF."}), 400

        text = ""
        for page in reader.pages:
            extracted = page.extract_text()
            if extracted:
                text += extracted + "\n"

        cleaned_text = text.strip()
        if not cleaned_text:
            return jsonify({"error": "No extractable text found in the uploaded PDF."}), 422

        return jsonify({"text": cleaned_text})
    except PdfReadError as err:
        return jsonify({"error": f"Invalid or corrupted PDF file: {str(err)}"}), 400
    except Exception as e:
        return jsonify({"error": f"Failed to parse PDF: {str(e)}"}), 500

@app.route('/api/expand-concept', methods=['POST'])
def expand_concept():
    client = get_gemini_client()
    if not client:
        return jsonify({
            "error": "Gemini API key is not configured. Please set the GEMINI_API_KEY in your .env file."
        }), 400

    data, err_resp = get_json_body()
    if err_resp:
        return err_resp

    notes = get_trimmed_str(data, "notes")
    concept_id = get_trimmed_str(data, "conceptId")
    concept_label = get_trimmed_str(data, "conceptLabel")

    if not notes or not concept_id or not concept_label:
        return jsonify({"error": "Notes, conceptId and conceptLabel are required."}), 400

    prompt = f"""You are an expert academic assistant.
The student is studying their notes and wants to perform a "Deep Dive" (expand) on the specific concept of "{concept_label}" (Node ID: "{concept_id}").

Based on their study notes:
{notes}

Generate 3-5 detailed sub-concepts or specific terms that expand and elaborate on "{concept_label}".
Return a JSON object containing exactly two keys: "nodes" and "edges".

The "nodes" array should contain objects, each representing a sub-concept, with:
- "id": a unique string (e.g. "sub_n1", "sub_n2", ...)
- "label": a short name of the sub-concept (1-4 words)
- "type": "detail" (since these are child details expanding the main concept)
- "description": a brief explanation of how this connects to "{concept_label}" (1-2 sentences)

The "edges" array should contain objects representing connections, with:
- "source": the parent node ID which is exactly "{concept_id}"
- "target": the ID of the new sub-concept node

Return ONLY valid structured JSON. Make sure the nodes fit cleanly in a tree format under "{concept_label}".

Input notes:
{notes}"""

    try:
        response = client.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        raw_text = extract_response_text(response)
        result = safe_json_loads(raw_text)
        return jsonify(result)
    except json.JSONDecodeError as je:
        return jsonify({
            "error": "Failed to parse API response as structured JSON.",
            "details": str(je),
            "raw": raw_text if 'raw_text' in locals() else ""
        }), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/transcribe-audio', methods=['POST'])
def transcribe_audio():
    client = get_gemini_client()
    if not client:
        return jsonify({
            "error": "Gemini API key is not configured. Please set the GEMINI_API_KEY in your .env file."
        }), 400

    if 'file' not in request.files:
        return jsonify({"error": "No file part in the request."}), 400
    
    file = request.files['file']
    if not file.filename:
        return jsonify({"error": "No selected file."}), 400

    try:
        audio_bytes = file.read()
        if not audio_bytes:
            return jsonify({"error": "Uploaded audio file is empty."}), 400
        if len(audio_bytes) > MAX_AUDIO_BYTES:
            return jsonify({"error": "Audio file exceeds the 20 MB inline transcription limit."}), 413

        mime_type = resolve_audio_mime_type(file.filename, file.content_type)
        
        prompt = "Transcribe this audio recording into detailed, clear study notes. Organize the transcript with clear headers, key points, and definitions where appropriate so the student can study it."
        
        response = client.generate_content([
            {
                "mime_type": mime_type,
                "data": audio_bytes
            },
            prompt
        ])
        
        return jsonify({"text": extract_response_text(response).strip()})
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": f"Failed to transcribe audio: {str(e)}"}), 500

@app.route('/api/grade-essay', methods=['POST'])
def grade_essay():
    client = get_gemini_client()
    if not client:
        return jsonify({
            "error": "Gemini API key is not configured. Please set the GEMINI_API_KEY in your .env file."
        }), 400

    data, err_resp = get_json_body()
    if err_resp:
        return err_resp

    notes = get_trimmed_str(data, "notes")
    question = get_trimmed_str(data, "essayQuestion")
    answer = get_trimmed_str(data, "essayAnswer")

    if not notes or not question or not answer:
        return jsonify({"error": "Notes, essayQuestion, and essayAnswer are required."}), 400

    prompt = f"""You are an expert academic examiner.
Grade the student's essay answer to the question based on the provided study notes context.

Question: {question}
Student's Essay Answer: {answer}

Study Notes Context:
{notes}

Evaluate the response and output a JSON object containing:
- "grade": integer (0 to 100) representing the overall mark
- "accuracyScore": integer (0 to 100) for how scientifically accurate the answer is compared to the notes
- "detailScore": integer (0 to 100) for how thorough and complete the answer is compared to the notes
- "clarityScore": integer (0 to 100) for grammar, structure, and expression
- "feedback": a detailed review (2-3 paragraphs) critiqueing strengths and weaknesses
- "modelAnswer": a short, exemplary model answer that would receive a 100% score
- "recommendations": an array of 3-5 concrete tips to improve their answer

Return ONLY valid structured JSON. Do not include conversational text or formatting outside the JSON.
"""

    try:
        response = client.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        raw_text = extract_response_text(response)
        result = safe_json_loads(raw_text)
        return jsonify(result)
    except json.JSONDecodeError as je:
        return jsonify({
            "error": "Failed to parse essay grading response as structured JSON.",
            "details": str(je),
            "raw": raw_text if 'raw_text' in locals() else ""
        }), 500
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@app.route('/api/generate-mnemonics', methods=['POST'])
def generate_mnemonics():
    client = get_gemini_client()
    if not client:
        return jsonify({"error": "Gemini API key is not configured. Please set the GEMINI_API_KEY in your .env file."}), 400

    data, err_resp = get_json_body()
    if err_resp:
        return err_resp

    notes = get_trimmed_str(data, "notes")
    raw_terms = data.get("terms")

    if not isinstance(raw_terms, list):
        return jsonify({"error": "Terms must be a non-empty list of strings."}), 400

    terms = [t.strip() for t in raw_terms if isinstance(t, str) and t.strip()]

    if not notes or not terms:
        return jsonify({"error": "Notes and terms are required."}), 400

    prompt = f"""You are an expert memory coach.
Analyze the following list of study terms and the provided notes, and create creative, memorable mnemonics (like acronyms, rhyming phrases, or story-based mental associations) to help the student memorize these concepts easily.

Terms to memorize:
{', '.join(terms)}

Study Notes Context:
{notes}

Return a JSON array of objects. Each object must represent a mnemonic helper and have:
- "term": the name of the concept or list
- "acronym": a short acronym (if applicable, e.g. "HOMES" for Great Lakes) or mnemonic abbreviation
- "phrase": the full mnemonic sentence/trick (e.g. "Huron, Ontario, Michigan, Erie, Superior")
- "description": a brief explanation of how to use this trick to recall the information (1-2 sentences)

Return ONLY valid structured JSON.
"""

    try:
        response = client.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        raw_text = extract_response_text(response)
        result = safe_json_loads(raw_text)
        return jsonify(result)
    except json.JSONDecodeError as je:
        return jsonify({
            "error": "Failed to parse mnemonics response as structured JSON.",
            "details": str(je),
            "raw": raw_text if 'raw_text' in locals() else ""
        }), 500
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    debug_mode = os.environ.get("FLASK_DEBUG", "false").strip().lower() in ("1", "true", "yes")
    app.run(debug=debug_mode, port=port)
