import io
import json
import os
import sys
import types
import unittest
from unittest.mock import MagicMock, patch

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)


def _install_optional_stubs():
    """Provide minimal module stubs when optional third-party packages are absent."""
    if "dotenv" not in sys.modules:
        try:
            import dotenv  # noqa: F401
        except ImportError:
            dotenv_stub = types.ModuleType("dotenv")
            dotenv_stub.load_dotenv = lambda *args, **kwargs: False
            sys.modules["dotenv"] = dotenv_stub

    if "google.generativeai" not in sys.modules:
        try:
            import google.generativeai  # noqa: F401
        except ImportError:
            google_pkg = sys.modules.setdefault("google", types.ModuleType("google"))
            genai_stub = types.ModuleType("google.generativeai")
            genai_stub.configure = MagicMock()
            genai_stub.GenerativeModel = MagicMock()
            google_pkg.generativeai = genai_stub
            sys.modules["google.generativeai"] = genai_stub


_install_optional_stubs()
import app as backend_app  # noqa: E402


class HelperUnitTests(unittest.TestCase):
    def test_safe_json_loads_extracts_prose_wrapped_fence_and_trailing_commas(self):
        raw = 'Here is the result:\n```json\n{"a": 1, "items": [1, 2,],}\n```\nDone.'
        parsed = backend_app.safe_json_loads(raw)
        self.assertEqual(parsed, {"a": 1, "items": [1, 2]})

    def test_safe_json_loads_rejects_empty_text(self):
        with self.assertRaises(json.JSONDecodeError):
            backend_app.safe_json_loads("   ")

    def test_validate_generated_payload_checks_required_shapes(self):
        ok, err = backend_app.validate_generated_payload("all", {
            "mindmap": {"nodes": [], "edges": []},
            "guide": {"summary": "ok"},
            "flashcards": [],
            "quiz": [],
        })
        self.assertTrue(ok)
        self.assertIsNone(err)

        ok, err = backend_app.validate_generated_payload("flashcards", {"not": "a list"})
        self.assertFalse(ok)
        self.assertIn("array", err)

        ok, err = backend_app.validate_generated_payload("mindmap", {"nodes": "bad"})
        self.assertFalse(ok)
        self.assertIn("nodes", err)

    def test_resolve_audio_mime_type_infers_from_extension_and_webm(self):
        self.assertEqual(backend_app.resolve_audio_mime_type("clip.mp3", "application/octet-stream"), "audio/mpeg")
        self.assertEqual(backend_app.resolve_audio_mime_type("voice.ogg", "application/octet-stream"), "audio/ogg")
        self.assertEqual(backend_app.resolve_audio_mime_type("rec.bin", "video/webm;codecs=opus"), "audio/webm")
        self.assertEqual(backend_app.resolve_audio_mime_type("rec.wav", "audio/wav;codecs=1"), "audio/wav")

    def test_parse_port_handles_invalid_and_valid_values(self):
        self.assertEqual(backend_app.parse_port("8080", 5000), 8080)
        self.assertEqual(backend_app.parse_port("", 5000), 5000)
        self.assertEqual(backend_app.parse_port("99999", 5000), 5000)
        self.assertEqual(backend_app.parse_port("abc", 5000), 5000)


class ApiEndpointTests(unittest.TestCase):
    def setUp(self):
        backend_app.app.config["TESTING"] = True
        self.client = backend_app.app.test_client()

    def test_config_status_reflects_env_key(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False):
            res = self.client.get("/api/config-status")
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.get_json()["status"], "missing_key")

        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}, clear=False):
            res = self.client.get("/api/config-status")
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.get_json()["status"], "configured")

    def test_generate_validates_inputs_and_malformed_ai_shape(self):
        mock_model = MagicMock()
        mock_model.generate_content.return_value = MagicMock(text='["unexpected-list"]')

        with patch.object(backend_app, "get_gemini_client", return_value=mock_model):
            bad_type = self.client.post("/api/generate", json={"notes": "bio", "type": "unknown"})
            self.assertEqual(bad_type.status_code, 400)

            empty_notes = self.client.post("/api/generate", json={"notes": "   ", "type": "guide"})
            self.assertEqual(empty_notes.status_code, 400)

            bad_shape = self.client.post("/api/generate", json={"notes": "bio", "type": "guide"})
            self.assertEqual(bad_shape.status_code, 502)

    def test_chat_sanitizes_history_and_returns_reply(self):
        mock_model = MagicMock()
        mock_model.generate_content.return_value = MagicMock(text="Cells convert glucose into ATP.")

        with patch.object(backend_app, "get_gemini_client", return_value=mock_model):
            res = self.client.post("/api/chat", json={
                "notes": "Cellular respiration overview",
                "messages": [
                    {"role": "assistant", "content": None},
                    {"role": "user", "content": "What is ATP used for?"}
                ]
            })
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.get_json()["reply"], "Cells convert glucose into ATP.")
            prompt_sent = mock_model.generate_content.call_args[0][0]
            self.assertNotIn("None", prompt_sent)

    def test_parse_pdf_rejects_empty_and_corrupted_files(self):
        class FakePdfReadError(Exception):
            pass

        fake_pypdf = types.ModuleType("pypdf")
        fake_pypdf_errors = types.ModuleType("pypdf.errors")
        fake_pypdf_errors.PdfReadError = FakePdfReadError

        def failing_reader(_stream):
            raise FakePdfReadError("EOF marker not found")

        fake_pypdf.PdfReader = failing_reader

        with patch.dict(sys.modules, {"pypdf": fake_pypdf, "pypdf.errors": fake_pypdf_errors}):
            empty_res = self.client.post("/api/parse-pdf", data={"file": (io.BytesIO(b""), "empty.pdf")}, content_type="multipart/form-data")
            self.assertEqual(empty_res.status_code, 400)

            corrupt_res = self.client.post("/api/parse-pdf", data={"file": (io.BytesIO(b"not-a-pdf"), "bad.pdf")}, content_type="multipart/form-data")
            self.assertEqual(corrupt_res.status_code, 400)
            self.assertIn("Invalid or corrupted PDF", corrupt_res.get_json()["error"])

    def test_transcribe_audio_uses_extension_mime_and_enforces_size_limit(self):
        mock_model = MagicMock()
        mock_model.generate_content.return_value = MagicMock(text="Transcribed lecture notes")

        with patch.object(backend_app, "get_gemini_client", return_value=mock_model):
            res = self.client.post(
                "/api/transcribe-audio",
                data={"file": (io.BytesIO(b"fake-webm"), "lecture.webm")},
                content_type="multipart/form-data",
            )
            self.assertEqual(res.status_code, 200)
            sent_part = mock_model.generate_content.call_args[0][0][0]
            self.assertEqual(sent_part["mime_type"], "audio/webm")

            with patch.object(backend_app, "MAX_AUDIO_BYTES", 4):
                too_large = self.client.post(
                    "/api/transcribe-audio",
                    data={"file": (io.BytesIO(b"123456"), "lecture.mp3")},
                    content_type="multipart/form-data",
                )
                self.assertEqual(too_large.status_code, 413)

    def test_grade_essay_and_mnemonics_shape_checks(self):
        mock_model = MagicMock()
        mock_model.generate_content.return_value = MagicMock(text='{"grade": 90}')

        with patch.object(backend_app, "get_gemini_client", return_value=mock_model):
            grade_res = self.client.post("/api/grade-essay", json={
                "notes": "Photosynthesis",
                "essayQuestion": "Explain light reactions",
                "essayAnswer": "They occur in thylakoids."
            })
            self.assertEqual(grade_res.status_code, 200)

            # A dict instead of a list for mnemonics should return 502
            mnem_res = self.client.post("/api/generate-mnemonics", json={
                "notes": "Photosynthesis",
                "terms": ["Chlorophyll"]
            })
            self.assertEqual(mnem_res.status_code, 502)


if __name__ == "__main__":
    unittest.main()
