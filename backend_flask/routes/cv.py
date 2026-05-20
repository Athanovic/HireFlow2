from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from flask import Blueprint, jsonify, request
from werkzeug.datastructures import FileStorage
from werkzeug.utils import secure_filename

from ..auth_utils import INSTANCE_DIR, get_current_user, get_db_connection, token_required


cv_bp = Blueprint("cvs", __name__)
CV_UPLOAD_DIR = INSTANCE_DIR / "cv_uploads"
ALLOWED_CV_EXTENSIONS = {"pdf", "doc", "docx", "txt", "rtf"}


def serialize_cv(row) -> dict[str, Any] | None:
    if not row:
        return None

    cv = dict(row)

    return {
        "id": cv["id"],
        "userId": cv["user_id"],
        "fullName": cv.get("full_name") or "",
        "email": cv.get("email") or "",
        "phone": cv.get("phone") or "",
        "currentRole": cv.get("current_role") or "",
        "skills": cv.get("skills") or "",
        "summary": cv.get("summary") or "",
        "expectedSalary": cv.get("expected_salary") or "",
        "fileName": cv.get("original_filename") or "profile.json",
        "hasFile": (cv.get("original_filename") or "profile.json") != "profile.json",
        "createdAt": cv.get("created_at"),
    }


def clean_text(value: Any, fallback: str = "") -> str:
    if value is None:
        return fallback

    return str(value).strip()


def get_cv_file() -> FileStorage | None:
    return (
        request.files.get("cvFile")
        or request.files.get("cv")
        or request.files.get("resume")
    )


def save_uploaded_cv(file: FileStorage | None, user_id: int) -> dict[str, str]:
    if not file or not file.filename:
        return {}

    original_filename = secure_filename(file.filename)
    extension = Path(original_filename).suffix.lower().lstrip(".")

    if extension not in ALLOWED_CV_EXTENSIONS:
        raise ValueError("CV must be a PDF, DOC, DOCX, TXT, or RTF file")

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
    stored_filename = f"user-{user_id}-{timestamp}-{original_filename}"
    user_dir = CV_UPLOAD_DIR / str(user_id)
    user_dir.mkdir(parents=True, exist_ok=True)
    file_path = user_dir / stored_filename
    file.save(file_path)

    return {
        "original_filename": original_filename,
        "stored_filename": stored_filename,
        "file_path": str(file_path.relative_to(INSTANCE_DIR)),
    }


@cv_bp.get("/me")
@token_required
def get_my_cv():
    user = get_current_user()

    with get_db_connection() as conn:
        row = conn.execute(
            """
            SELECT *
            FROM cvs
            WHERE user_id = ?
            ORDER BY id DESC
            LIMIT 1
            """,
            (user["id"],),
        ).fetchone()

    return jsonify({"data": serialize_cv(row)})


@cv_bp.post("/")
@token_required
def upsert_cv():
    user = get_current_user()
    data = request.form if request.form else (request.get_json(silent=True) or {})

    try:
        file_fields = save_uploaded_cv(get_cv_file(), user["id"])
    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    fields: dict[str, Any] = {
        "full_name": clean_text(data.get("fullName") or data.get("full_name") or user["name"]),
        "email": clean_text(data.get("email") or user["email"]),
        "phone": clean_text(data.get("phone")),
        "current_role": clean_text(data.get("currentRole") or data.get("current_role")),
        "skills": clean_text(data.get("skills")),
        "summary": clean_text(data.get("summary")),
        "expected_salary": clean_text(data.get("expectedSalary") or data.get("expected_salary")),
    }

    with get_db_connection() as conn:
        existing = conn.execute(
            "SELECT id FROM cvs WHERE user_id = ? ORDER BY id DESC LIMIT 1",
            (user["id"],),
        ).fetchone()

        if existing:
            conn.execute(
                """
                UPDATE cvs
                SET full_name = ?, email = ?, phone = ?, current_role = ?,
                    skills = ?, summary = ?, expected_salary = ?,
                    original_filename = COALESCE(?, original_filename),
                    stored_filename = COALESCE(?, stored_filename),
                    file_path = COALESCE(?, file_path)
                WHERE id = ? AND user_id = ?
                """,
                (
                    fields["full_name"],
                    fields["email"],
                    fields["phone"],
                    fields["current_role"],
                    fields["skills"],
                    fields["summary"],
                    fields["expected_salary"],
                    file_fields.get("original_filename"),
                    file_fields.get("stored_filename"),
                    file_fields.get("file_path"),
                    existing["id"],
                    user["id"],
                ),
            )
            cv_id = existing["id"]
        else:
            cursor = conn.execute(
                """
                INSERT INTO cvs (
                    user_id, original_filename, stored_filename, file_path,
                    full_name, email, phone, current_role, skills, summary, expected_salary
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    user["id"],
                    file_fields.get("original_filename", "profile.json"),
                    file_fields.get("stored_filename", "profile.json"),
                    file_fields.get("file_path", "profile.json"),
                    fields["full_name"],
                    fields["email"],
                    fields["phone"],
                    fields["current_role"],
                    fields["skills"],
                    fields["summary"],
                    fields["expected_salary"],
                ),
            )
            cv_id = cursor.lastrowid

        row = conn.execute("SELECT * FROM cvs WHERE id = ?", (cv_id,)).fetchone()

    return jsonify({
        "message": "Profile saved successfully",
        "data": serialize_cv(row),
    })


@cv_bp.delete("/me")
@token_required
def delete_my_cv():
    user = get_current_user()

    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT file_path
            FROM cvs
            WHERE user_id = ?
            """,
            (user["id"],),
        ).fetchall()

        conn.execute("DELETE FROM cvs WHERE user_id = ?", (user["id"],))

    for row in rows:
        stored_path = Path(row["file_path"] or "")

        if not stored_path or str(stored_path) == "profile.json":
            continue

        file_path = stored_path if stored_path.is_absolute() else INSTANCE_DIR / stored_path

        try:
            if file_path.is_file():
                file_path.unlink()
        except OSError:
            pass

    return jsonify({"message": "CV deleted"})
