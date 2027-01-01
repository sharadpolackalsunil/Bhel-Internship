"""
FastAPI Backend for MITS Gwalior Dashboard
Serves the published semester results to the React frontend. Personal details (IUMS
profile, contact details, parents, fees) are deliberately never served.
"""

import os
import csv
import re
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="MITS Gwalior Dashboard API")

# Allow CORS for local React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")

# Exported results file for each semester the dashboard can show
SEMESTER_FILES = {
    4: "results.csv",
    5: "results_sem5.csv",
}
DEFAULT_SEMESTER = 4


def read_csv_safe(filename):
    """Read a CSV file and return list of dicts. Returns [] if file missing."""
    path = os.path.join(DATA_DIR, filename)
    if not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        return [row for row in reader if any(v.strip() for v in row.values())]


# ─── Results Endpoints ────────────────────────────────────────────

def read_semester_results(semester):
    """Read the results of one semester. 404 if the semester is not configured."""
    if semester not in SEMESTER_FILES:
        raise HTTPException(status_code=404, detail=f"Semester {semester} is not available")
    return read_csv_safe(SEMESTER_FILES[semester])


def _subjects(row):
    """Collect the "<code> [T|P] Grade / Total Credit" columns a student has values in."""
    subjects = []
    for column, grade in row.items():
        match = re.match(r"(\S+) \[([TP])\] Grade$", column)
        if not match or not grade:
            continue
        code, kind = match.groups()
        subjects.append({
            "code": code,
            "type": kind,
            "credits": _safe_float(row.get(f"{code} [{kind}] Total Credit", "")) or 0,
            "grade": grade,
        })
    return subjects


@app.get("/api/semesters")
def get_semesters():
    """List the semesters and whether their results have been exported yet."""
    return {
        "default": DEFAULT_SEMESTER,
        "semesters": [
            {"semester": sem, "available": os.path.exists(os.path.join(DATA_DIR, filename))}
            for sem, filename in SEMESTER_FILES.items()
        ],
    }


@app.get("/api/results")
def get_results(semester: int = DEFAULT_SEMESTER):
    """Return one semester's result data (simplified to key columns)."""
    rows = read_semester_results(semester)
    simplified = []
    for r in rows:
        simplified.append({
            "enrollment": r.get("Enrollment_No", ""),
            "name": r.get("Student_Name", ""),
            "branch": r.get("Branch", ""),
            "branch_code": r.get("Branch_Code", ""),
            "semester": r.get("Semester", ""),
            "program": r.get("Program", ""),
            "sgpa": _safe_float(r.get("SGPA", "")),
            "cgpa": _safe_float(r.get("CGPA", "")),
            "result_status": r.get("Result_Status", ""),
            "total_marks": r.get("Total_Marks", ""),
            "max_marks": r.get("Max_Marks", ""),
            "rank": _safe_int(r.get("Rank", "")),
            "subjects": _subjects(r),
        })
    return {"results": simplified, "total": len(simplified)}


@app.get("/api/analytics")
def get_analytics(semester: int = DEFAULT_SEMESTER):
    """Pre-compute analytics from one semester's results data."""
    rows = read_semester_results(semester)
    if not rows:
        return {"error": "No results data found"}

    simplified = []
    for r in rows:
        simplified.append({
            "enrollment": r.get("Enrollment_No", ""),
            "name": r.get("Student_Name", ""),
            "branch": r.get("Branch", ""),
            "branch_code": r.get("Branch_Code", ""),
            "sgpa": _safe_float(r.get("SGPA", "")),
            "result_status": r.get("Result_Status", ""),
            "rank": _safe_int(r.get("Rank", "")),
        })

    # ── Top 5 per branch ──
    branches = {}
    for s in simplified:
        bc = s["branch_code"] or s["branch"]
        if bc not in branches:
            branches[bc] = []
        branches[bc].append(s)

    top5_per_branch = {}
    for bc, students in branches.items():
        sorted_students = sorted(students, key=lambda x: x["sgpa"] or 0, reverse=True)
        top5_per_branch[bc] = sorted_students[:5]

    # ── Top 10 overall (department = entire AI dept) ──
    all_sorted = sorted(simplified, key=lambda x: x["sgpa"] or 0, reverse=True)
    top10_dept = all_sorted[:10]

    # ── Branch averages ──
    branch_averages = {}
    for bc, students in branches.items():
        sgpas = [s["sgpa"] for s in students if s["sgpa"] is not None]
        if sgpas:
            branch_averages[bc] = {
                "avg_sgpa": round(sum(sgpas) / len(sgpas), 2),
                "total_students": len(students),
                "pass_count": sum(1 for s in students if s["result_status"] and "PASS" in s["result_status"].upper() and "FAIL" not in s["result_status"].upper()),
                "fail_count": sum(1 for s in students if s["result_status"] and "FAIL" in s["result_status"].upper()),
            }

    # ── SGPA distribution ──
    sgpa_distribution = {"0-4": 0, "4-5": 0, "5-6": 0, "6-7": 0, "7-8": 0, "8-9": 0, "9-10": 0}
    for s in simplified:
        sgpa = s["sgpa"]
        if sgpa is None:
            continue
        if sgpa < 4: sgpa_distribution["0-4"] += 1
        elif sgpa < 5: sgpa_distribution["4-5"] += 1
        elif sgpa < 6: sgpa_distribution["5-6"] += 1
        elif sgpa < 7: sgpa_distribution["6-7"] += 1
        elif sgpa < 8: sgpa_distribution["7-8"] += 1
        elif sgpa < 9: sgpa_distribution["8-9"] += 1
        else: sgpa_distribution["9-10"] += 1

    return {
        "top5_per_branch": top5_per_branch,
        "top10_department": top10_dept,
        "branch_averages": branch_averages,
        "sgpa_distribution": sgpa_distribution,
        "total_students": len(simplified),
    }


def _safe_float(val):
    try:
        return float(val)
    except (ValueError, TypeError):
        return None


def _safe_int(val):
    try:
        return int(val)
    except (ValueError, TypeError):
        return None


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
