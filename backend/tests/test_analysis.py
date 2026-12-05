from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient
from google.genai import errors as genai_errors
from google.genai import types as genai_types

from app.core.config import Settings
from app.main import app
from app.schemas.analysis import GeminiAnalysisDraft, GeminiIssueDraft
from app.services.prompt_service import build_analysis_prompt


def _test_settings(
    api_key: str = "test-fake-key-for-unit-tests",
    fallback_model: str = "",
) -> Settings:
    return Settings(
        app_name="CodeLens",
        app_version="0.1.0",
        environment="test",
        allowed_origins=["http://localhost:5173"],
        max_code_bytes=102400,
        gemini_api_key=api_key,
        gemini_model="gemini-3.8-flash",
        gemini_fallback_model=fallback_model,
        gemini_thinking_level="LOW",
        gemini_max_output_tokens=4096,
        gemini_timeout_s=20,
        gemini_max_retries=1,
        gemini_retry_backoff_s=1.0,
    )


def _mock_client_with_response(response_obj: object, captured: dict | None = None):
    class FakeModels:
        def generate_content(self, **kwargs):
            if captured is not None:
                captured["calls"] = captured.get("calls", 0) + 1
                captured["last_kwargs"] = kwargs
            return response_obj

    class FakeClient:
        def __init__(self, **kwargs):
            if captured is not None:
                captured["client_kwargs"] = kwargs
            self.models = FakeModels()

    return FakeClient


def _mock_client_sequence(outcomes: list[object], captured: dict | None = None):
    class FakeModels:
        def generate_content(self, **kwargs):
            idx = captured.get("calls", 0) if captured is not None else 0
            if captured is not None:
                captured["calls"] = idx + 1
                captured.setdefault("models", []).append(kwargs.get("model"))
            item = outcomes[min(idx, len(outcomes) - 1)]
            if isinstance(item, Exception):
                raise item
            return item

    class FakeClient:
        def __init__(self, **kwargs):
            if captured is not None:
                captured["client_kwargs"] = kwargs
            self.models = FakeModels()

    return FakeClient


def test_health_endpoint() -> None:
    with TestClient(app) as client:
        res_api = client.get("/api/health")
        res_root = client.get("/health")
    for res in (res_api, res_root):
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "healthy"
        assert body["application"] == "CodeLens"
        assert isinstance(body["model"], str) and len(body["model"]) > 0
        assert isinstance(body["version"], str) and len(body["version"]) > 0


def test_cors_origins_normalizes_trailing_slashes() -> None:
    from app.core.config import get_settings

    get_settings.cache_clear()
    try:
        with patch.dict(
            "os.environ",
            {"CORS_ORIGINS": "https://codelens.example.com/, http://localhost:5173/"},
        ):
            settings = get_settings()
            assert settings.allowed_origins == [
                "https://codelens.example.com",
                "http://localhost:5173",
            ]
    finally:
        get_settings.cache_clear()


def test_valid_python_code_analysis_and_low_thinking_config() -> None:
    draft = GeminiAnalysisDraft(
        quality_score=84,
        summary="Generally readable Python function with one minor suggestion.",
        issues=[
            GeminiIssueDraft(
                type="suggestion",
                severity="low",
                title="Add return type annotation",
                line_start=1,
                line_end=1,
                explanation="Adding explicit return types improves readability.",
                suggestion="Annotate the return type with -> int.",
                corrected_code="def add(a: int, b: int) -> int:",
            )
        ],
    )
    fake_resp = SimpleNamespace(parsed=draft, text=draft.model_dump_json())
    captured: dict = {}

    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings()),
        patch(
            "app.services.gemini_service.genai.Client",
            _mock_client_with_response(fake_resp, captured),
        ),
        TestClient(app) as client,
    ):
        res = client.post(
            "/api/v1/analyze",
            json={"code": "def add(a: int, b: int):\n    return a + b", "language": "python"},
        )

    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "completed"
    assert body["quality_score"] == 84
    assert body["issue_summary"] == {
        "critical": 0,
        "bugs": 0,
        "security": 0,
        "suggestions": 1,
    }

    # Verify LOW thinking level, max_output_tokens, and 20s (20000 ms) timeout
    gen_config = captured["last_kwargs"]["config"]
    assert gen_config.max_output_tokens == 4096
    assert gen_config.thinking_config.thinking_level == genai_types.ThinkingLevel.LOW
    assert captured["client_kwargs"]["http_options"].timeout == 20000


def test_syntax_error_logical_bug_and_security_issues() -> None:
    draft = GeminiAnalysisDraft(
        quality_score=28,
        summary="Contains a syntax error, division by zero risk, and SQL injection.",
        issues=[
            GeminiIssueDraft(
                type="syntax_error",
                severity="high",
                title="Missing colon in function definition",
                line_start=1,
                line_end=1,
                explanation="Python function headers must end with a colon.",
                suggestion="Add ':' at the end of line 1.",
                corrected_code="def query_user(cursor, user_id, count):",
            ),
            GeminiIssueDraft(
                type="bug",
                severity="medium",
                title="Possible division by zero",
                line_start=2,
                line_end=2,
                explanation="If count is 0, dividing by count raises ZeroDivisionError.",
                suggestion="Guard against count == 0 before dividing.",
                corrected_code="ratio = 100 / count if count else 0",
            ),
            GeminiIssueDraft(
                type="security",
                severity="critical",
                title="SQL injection via f-string",
                line_start=3,
                line_end=3,
                explanation="Interpolating user_id directly into SQL enables SQL injection.",
                suggestion="Use parameterized queries instead of string formatting.",
                corrected_code='cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))',
            ),
        ],
    )
    fake_resp = SimpleNamespace(parsed=draft, text=draft.model_dump_json())
    sample = (
        "def query_user(cursor, user_id, count)\n"
        "    ratio = 100 / count\n"
        '    cursor.execute(f"SELECT * FROM users WHERE id = {user_id}")'
    )

    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings()),
        patch("app.services.gemini_service.genai.Client", _mock_client_with_response(fake_resp)),
        TestClient(app) as client,
    ):
        res = client.post("/api/v1/analyze", json={"code": sample, "language": "python"})

    assert res.status_code == 200
    body = res.json()
    assert body["issue_summary"] == {
        "critical": 1,
        "bugs": 1,
        "security": 1,
        "suggestions": 0,
    }


def test_clean_simple_code_returns_zero_issues() -> None:
    draft = GeminiAnalysisDraft(
        quality_score=95,
        summary="Clean and concise function; no obvious issues identified in this snippet.",
        issues=[],
    )
    fake_resp = SimpleNamespace(parsed=draft, text=draft.model_dump_json())

    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings()),
        patch("app.services.gemini_service.genai.Client", _mock_client_with_response(fake_resp)),
        TestClient(app) as client,
    ):
        res = client.post(
            "/api/v1/analyze",
            json={"code": "def square(n: int) -> int:\n    return n * n\n", "language": "python"},
        )

    assert res.status_code == 200
    assert res.json()["issues"] == []


def test_empty_and_unsupported_language_return_422() -> None:
    with TestClient(app) as client:
        empty_res = client.post("/api/v1/analyze", json={"code": "", "language": "python"})
        ws_res = client.post("/api/v1/analyze", json={"code": "   \n  ", "language": "python"})
        lang_res = client.post("/api/v1/analyze", json={"code": "fn main() {}", "language": "rust"})

    assert empty_res.status_code == 422
    assert ws_res.status_code == 422
    assert lang_res.status_code == 422


def test_missing_api_key_returns_503_without_retry() -> None:
    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings(api_key="")),
        patch("app.services.gemini_service.time.sleep") as mock_sleep,
        TestClient(app) as client,
    ):
        res = client.post(
            "/api/v1/analyze",
            json={"code": "print('hello')", "language": "python"},
        )

    assert res.status_code == 503
    mock_sleep.assert_not_called()


def test_permanent_errors_do_not_retry() -> None:
    api_401 = genai_errors.APIError(401, {"error": {"message": "API key invalid"}})
    api_400 = genai_errors.APIError(400, {"error": {"message": "Malformed request"}})

    for err in (api_401, api_400):
        captured: dict = {}
        with (
            patch(
                "app.services.analysis_service.get_settings",
                return_value=_test_settings(fallback_model="gemini-3.5-flash-lite"),
            ),
            patch(
                "app.services.gemini_service.genai.Client",
                _mock_client_sequence([err], captured),
            ),
            patch("app.services.gemini_service.time.sleep") as mock_sleep,
            TestClient(app) as client,
        ):
            res = client.post(
                "/api/v1/analyze",
                json={"code": "print(1)", "language": "python"},
            )

        assert res.status_code == 502
        assert captured["calls"] == 1
        mock_sleep.assert_not_called()


def test_invalid_ai_json_returns_502_without_retry() -> None:
    fake_resp = SimpleNamespace(parsed=None, text="{not valid json")
    captured: dict = {}

    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings()),
        patch(
            "app.services.gemini_service.genai.Client",
            _mock_client_with_response(fake_resp, captured),
        ),
        patch("app.services.gemini_service.time.sleep") as mock_sleep,
        TestClient(app) as client,
    ):
        res = client.post(
            "/api/v1/analyze",
            json={"code": "print('hello')", "language": "python"},
        )

    assert res.status_code == 502
    assert captured["calls"] == 1
    mock_sleep.assert_not_called()


def test_transient_error_retries_once_then_succeeds() -> None:
    api_504 = genai_errors.APIError(504, {"error": {"message": "Gateway timeout"}})
    draft = GeminiAnalysisDraft(
        quality_score=90,
        summary="Recovered on retry.",
        issues=[],
    )
    fake_resp = SimpleNamespace(parsed=draft, text=draft.model_dump_json())
    captured: dict = {}

    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings()),
        patch(
            "app.services.gemini_service.genai.Client",
            _mock_client_sequence([api_504, fake_resp], captured),
        ),
        patch("app.services.gemini_service.time.sleep") as mock_sleep,
        TestClient(app) as client,
    ):
        res = client.post(
            "/api/v1/analyze",
            json={"code": "print(1)", "language": "python"},
        )

    assert res.status_code == 200
    assert res.json()["quality_score"] == 90
    assert captured["calls"] == 2
    mock_sleep.assert_called_once_with(1.0)


def test_transient_errors_stop_after_one_retry() -> None:
    api_500 = genai_errors.APIError(500, {"error": {"message": "Internal error"}})
    api_429 = genai_errors.APIError(429, {"error": {"message": "Resource exhausted"}})

    captured_500: dict = {}
    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings()),
        patch(
            "app.services.gemini_service.genai.Client",
            _mock_client_sequence([api_500, api_500, api_500], captured_500),
        ),
        patch("app.services.gemini_service.time.sleep") as mock_sleep_500,
        TestClient(app) as client,
    ):
        res_500 = client.post("/api/v1/analyze", json={"code": "print(1)", "language": "python"})

    captured_429: dict = {}
    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings()),
        patch(
            "app.services.gemini_service.genai.Client",
            _mock_client_sequence([api_429, api_429], captured_429),
        ),
        patch("app.services.gemini_service.time.sleep") as mock_sleep_429,
        TestClient(app) as client,
    ):
        res_429 = client.post("/api/v1/analyze", json={"code": "print(1)", "language": "python"})

    assert res_500.status_code == 502
    assert captured_500["calls"] == 2
    mock_sleep_500.assert_called_once_with(1.0)

    assert res_429.status_code == 429
    assert captured_429["calls"] == 2
    mock_sleep_429.assert_called_once_with(1.0)


def test_timeout_retries_once_and_returns_504() -> None:
    captured: dict = {}
    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings()),
        patch(
            "app.services.gemini_service.genai.Client",
            _mock_client_sequence([TimeoutError("t1"), TimeoutError("t2")], captured),
        ),
        patch("app.services.gemini_service.time.sleep") as mock_sleep,
        TestClient(app) as client,
    ):
        res = client.post("/api/v1/analyze", json={"code": "print(1)", "language": "python"})

    assert res.status_code == 504
    assert captured["calls"] == 2
    mock_sleep.assert_called_once_with(1.0)


def test_configured_fallback_model_only_used_when_set() -> None:
    api_504 = genai_errors.APIError(504, {"error": {"message": "Gateway timeout"}})
    draft = GeminiAnalysisDraft(
        quality_score=88,
        summary="Analyzed with fallback model.",
        issues=[],
    )
    fake_resp = SimpleNamespace(parsed=draft, text=draft.model_dump_json())
    captured: dict = {}

    with (
        patch(
            "app.services.analysis_service.get_settings",
            return_value=_test_settings(fallback_model="gemini-3.5-flash-lite"),
        ),
        patch(
            "app.services.gemini_service.genai.Client",
            _mock_client_sequence([api_504, api_504, fake_resp], captured),
        ),
        patch("app.services.gemini_service.time.sleep"),
        TestClient(app) as client,
    ):
        res = client.post("/api/v1/analyze", json={"code": "print(1)", "language": "python"})

    assert res.status_code == 200
    assert captured["models"] == [
        "gemini-3.8-flash",
        "gemini-3.8-flash",
        "gemini-3.5-flash-lite",
    ]


def test_out_of_range_line_numbers_are_discarded() -> None:
    draft = GeminiAnalysisDraft(
        quality_score=70,
        summary="Mixed valid and invalid line findings.",
        issues=[
            GeminiIssueDraft(
                type="bug",
                severity="medium",
                title="Valid line 2 issue",
                line_start=2,
                line_end=2,
                explanation="Valid issue inside file bounds.",
                suggestion="Fix line 2.",
            ),
            GeminiIssueDraft(
                type="bug",
                severity="high",
                title="Fabricated line 99 issue",
                line_start=99,
                line_end=101,
                explanation="Should be discarded.",
                suggestion="Discard me.",
            ),
            GeminiIssueDraft(
                type="suggestion",
                severity="info",
                title="Inverted range issue",
                line_start=3,
                line_end=1,
                explanation="Should be discarded.",
                suggestion="Discard me.",
            ),
            GeminiIssueDraft(
                type="suggestion",
                severity="info",
                title="File-level suggestion",
                line_start=None,
                line_end=None,
                explanation="Valid null-line finding.",
                suggestion="Add docstring.",
            ),
        ],
    )
    fake_resp = SimpleNamespace(parsed=draft, text=draft.model_dump_json())
    three_line_code = "x = 1\ny = x / 0\nprint(y)"

    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings()),
        patch("app.services.gemini_service.genai.Client", _mock_client_with_response(fake_resp)),
        TestClient(app) as client,
    ):
        res = client.post(
            "/api/v1/analyze",
            json={"code": three_line_code, "language": "python"},
        )

    assert res.status_code == 200
    issues = res.json()["issues"]
    assert len(issues) == 2
    assert issues[0]["title"] == "Valid line 2 issue"
    assert issues[1]["title"] == "File-level suggestion"
    assert issues[1]["line_start"] is None


def test_prompt_numbers_lines_and_code_never_executes() -> None:
    dangerous_code = "raise RuntimeError('MUST_NOT_EXECUTE')\n__import__('sys').exit(99)"
    prompt, line_count = build_analysis_prompt(dangerous_code, "python")
    assert line_count == 2
    assert "   1 | raise RuntimeError('MUST_NOT_EXECUTE')" in prompt
    assert '<submitted_code language="python">' in prompt


def test_analysis_modes_and_optional_enriched_fields() -> None:
    from app.schemas.analysis import CategoryScores, SuggestedTestCase

    draft = GeminiAnalysisDraft(
        quality_score=76,
        summary="Security issues found; improved version and tests provided.",
        category_scores=CategoryScores(
            correctness=85,
            security=40,
            performance=80,
            readability=88,
            maintainability=82,
        ),
        time_complexity="O(n)",
        space_complexity="O(1)",
        improved_code="```python\ndef safe(x: int) -> int:\n    return x + 1\n```",
        suggested_tests=[
            SuggestedTestCase(
                name="test_safe_positive",
                description="Verifies positive integer increment.",
                code="def test_safe_positive():\n    assert safe(2) == 3",
            )
        ],
        issues=[],
    )
    fake_resp = SimpleNamespace(parsed=draft, text=draft.model_dump_json())
    captured: dict = {}

    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings()),
        patch(
            "app.services.gemini_service.genai.Client",
            _mock_client_with_response(fake_resp, captured),
        ),
        TestClient(app) as client,
    ):
        res = client.post(
            "/api/v1/analyze",
            json={
                "code": "def unsafe(x):\n    return x + 1",
                "language": "python",
                "analysis_mode": "security",
            },
        )
        invalid_mode = client.post(
            "/api/v1/analyze",
            json={
                "code": "def unsafe(x):\n    return x + 1",
                "language": "python",
                "analysis_mode": "invalid_mode",
            },
        )

    assert res.status_code == 200
    body = res.json()
    assert body["analysis_mode"] == "security"
    assert body["category_scores"]["security"] == 40
    assert body["time_complexity"] == "O(n)"
    assert body["space_complexity"] == "O(1)"
    assert body["improved_code"] == "def safe(x: int) -> int:\n    return x + 1"
    assert len(body["suggested_tests"]) == 1
    assert "MODE: SECURITY" in captured["last_kwargs"]["contents"]
    assert invalid_mode.status_code == 422


def test_explain_level_default_beginner_and_sanitization() -> None:
    draft = GeminiAnalysisDraft(
        quality_score=55,
        summary="Found one security bug in database query.",
        fix_first="  Replace string formatting in SQL query with parameters first.  ",
        good_things=[
            "  Uses a clear function name `get_user`. ",
            "   ",
            "Uses a clear function name `get_user`.",
            "Separates query logic into a helper.",
        ],
        issues=[
            GeminiIssueDraft(
                type="security",
                severity="critical",
                title="SQL Injection via f-string",
                line_start=2,
                line_end=2,
                explanation="Interpolates user input directly into SQL.",
                suggestion="Use parameterized queries.",
                plain_title="  Unsafe text inside database command  ",
                what_happened="  User input is glued directly into the SQL command text. ",
                why_it_matters="  Someone could type special characters to read or delete data. ",
                how_to_fix="  Pass user_id as a `?` parameter to cursor.execute(). ",
                beginner_tip="   ",
            )
        ],
    )
    fake_resp = SimpleNamespace(parsed=draft, text=draft.model_dump_json())
    captured: dict = {}

    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings()),
        patch(
            "app.services.gemini_service.genai.Client",
            _mock_client_with_response(fake_resp, captured),
        ),
        TestClient(app) as client,
    ):
        res_default = client.post(
            "/api/v1/analyze",
            json={
                "code": "def get_user(uid):\n    return f'SELECT * FROM users WHERE id={uid}'",
                "language": "python",
            },
        )
        res_standard = client.post(
            "/api/v1/analyze",
            json={
                "code": "def get_user(uid):\n    return f'SELECT * FROM users WHERE id={uid}'",
                "language": "python",
                "explain_level": "standard",
            },
        )
        res_invalid = client.post(
            "/api/v1/analyze",
            json={
                "code": "x = 1",
                "language": "python",
                "explain_level": "expert",
            },
        )

    assert res_default.status_code == 200
    default_body = res_default.json()
    assert default_body["explain_level"] == "beginner"
    assert default_body["fix_first"] == "Replace string formatting in SQL query with parameters first."
    assert default_body["good_things"] == [
        "Uses a clear function name `get_user`.",
        "Separates query logic into a helper.",
    ]
    issue = default_body["issues"][0]
    assert issue["plain_title"] == "Unsafe text inside database command"
    assert issue["what_happened"] == "User input is glued directly into the SQL command text."
    assert issue["why_it_matters"] == "Someone could type special characters to read or delete data."
    assert issue["how_to_fix"] == "Pass user_id as a `?` parameter to cursor.execute()."
    assert issue["beginner_tip"] is None

    assert res_standard.status_code == 200
    assert res_standard.json()["explain_level"] == "standard"
    assert "EXPLANATION LEVEL: STANDARD" in captured["last_kwargs"]["contents"]
    assert res_invalid.status_code == 422


def test_optional_beginner_fields_omitted_backward_compatible() -> None:
    draft = GeminiAnalysisDraft(
        quality_score=88,
        summary="Clean helper function.",
        issues=[
            GeminiIssueDraft(
                type="suggestion",
                severity="low",
                title="Add type hint",
                line_start=1,
                line_end=1,
                explanation="Missing return type annotation.",
                suggestion="Add -> int return type.",
            )
        ],
    )
    fake_resp = SimpleNamespace(parsed=draft, text=draft.model_dump_json())

    with (
        patch("app.services.analysis_service.get_settings", return_value=_test_settings()),
        patch(
            "app.services.gemini_service.genai.Client",
            _mock_client_with_response(fake_resp),
        ),
        TestClient(app) as client,
    ):
        res = client.post(
            "/api/v1/analyze",
            json={"code": "def f(x):\n    return x", "language": "python"},
        )

    assert res.status_code == 200
    body = res.json()
    assert body["explain_level"] == "beginner"
    assert body["fix_first"] is None
    assert body["good_things"] is None
    assert body["issues"][0]["what_happened"] is None
    assert body["issues"][0]["why_it_matters"] is None
    assert body["issues"][0]["how_to_fix"] is None


def test_api_error_logging_includes_details_and_redacts_secrets(caplog) -> None:
    secret_key = "test-secret-api-key-123456"
    api_400 = genai_errors.APIError(
        400,
        {
            "error": {
                "code": 400,
                "status": "INVALID_ARGUMENT",
                "message": (
                    f"Thinking config unsupported on request?key={secret_key} "
                    "and AIzaSyDummySecretValue999"
                ),
                "details": [{"@type": "type.googleapis.com/google.rpc.BadRequest", "reason": "UNSUPPORTED_FIELD"}],
            }
        },
    )

    with (
        caplog.at_level("WARNING", logger="app.services.gemini_service"),
        patch(
            "app.services.analysis_service.get_settings",
            return_value=_test_settings(api_key=secret_key),
        ),
        patch(
            "app.services.gemini_service.genai.Client",
            _mock_client_sequence([api_400]),
        ),
        TestClient(app) as client,
    ):
        res = client.post(
            "/api/v1/analyze",
            json={"code": "print(1)", "language": "python"},
        )

    assert res.status_code == 502
    records_text = "\n".join(rec.getMessage() for rec in caplog.records)
    assert "status_code=400" in records_text
    assert "api_status=INVALID_ARGUMENT" in records_text
    assert "Thinking config unsupported" in records_text
    assert "UNSUPPORTED_FIELD" in records_text
    assert secret_key not in records_text
    assert "AIzaSyDummySecretValue999" not in records_text
    assert "[REDACTED]" in records_text
