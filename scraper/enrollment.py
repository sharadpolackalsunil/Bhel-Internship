"""
Enrollment Number Generator
==============================
Generates enrollment numbers for 9 branches at MITS Gwalior:
    - BTAD24O1001 to BTAD24O1077  (AI & Data Science)
    - BTAM24O1001 to BTAM24O1077  (AI & Machine Learning)
    - BTAI24O1001 to BTAI24O1077  (Artificial Intelligence)
    - BTCB24O1001 to BTCB24O1075  (CS & Business Systems)
    - BTET24O1001 to BTET24O1156  (Electronics & Telecom)
    - BTEL24O1001 to BTEL24O1159  (Electronics Engineering)
    - BTCE24O1001 to BTCE24O1110  (Civil Engineering)
    - BTCD24O1001 to BTCD24O1078  (Computer Science & Design)
    - BTCS24O1001 to BTCS24O1154  (Computer Science & Engineering)

Format: BTxx24O1YYY
    BT  = B.Tech
    xx  = Branch code (AD/AM/AI/CB/ET/EL/CE/CD/CS)
    24  = Year
    O1  = Section/campus code
    YYY = Roll number (ranges above)
"""

import json
import os

# Branch configuration
BRANCHES = {
    'BTAD': {
        'code': 'BTAD',
        'prefix': 'BTAD24O1',
        'name': 'AI & Data Science',
        'short_name': 'AI_DS',
        'start_roll': 1,
        'end_roll': 77,
    },
    'BTAM': {
        'code': 'BTAM',
        'prefix': 'BTAM24O1',
        'name': 'AI & Machine Learning',
        'short_name': 'AI_ML',
        'start_roll': 1,
        'end_roll': 77,
    },
    'BTAI': {
        'code': 'BTAI',
        'prefix': 'BTAI24O1',
        'name': 'Artificial Intelligence',
        'short_name': 'AI',
        'start_roll': 1,
        'end_roll': 77,
    },
    'BTCB': {
        'code': 'BTCB',
        'prefix': 'BTCB24O1',
        'name': 'CS & Business Systems',
        'short_name': 'CSBS',
        'start_roll': 1,
        'end_roll': 75,
    },
    'BTET': {
        'code': 'BTET',
        'prefix': 'BTET24O1',
        'name': 'Electronics & Telecom',
        'short_name': 'ET',
        'start_roll': 1,
        'end_roll': 156,
    },
    'BTEL': {
        'code': 'BTEL',
        'prefix': 'BTEL24O1',
        'name': 'Electronics Engineering',
        'short_name': 'EC',
        'start_roll': 1,
        'end_roll': 159,
    },
    'BTCE': {
        'code': 'BTCE',
        'prefix': 'BTCE24O1',
        'name': 'Civil Engineering',
        'short_name': 'CE',
        'start_roll': 1,
        'end_roll': 110,
    },
    'BTCD': {
        'code': 'BTCD',
        'prefix': 'BTCD24O1',
        'name': 'Computer Science & Design',
        'short_name': 'CSD',
        'start_roll': 1,
        'end_roll': 78,
    },
    'BTCS': {
        'code': 'BTCS',
        'prefix': 'BTCS24O1',
        'name': 'Computer Science & Engineering',
        'short_name': 'CSE',
        'start_roll': 1,
        'end_roll': 154,
    },
}

# Students who changed branch keep their old enrollment number. They are listed in a file that
# git ignores, because enrollment numbers identify people. Format, per branch code:
#   {"BTXX": {"exclude_rolls": [rolls now in another branch], "extra_enrollments": [numbers moved in]}}
MOVES_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'branch_moves.json')
if os.path.exists(MOVES_FILE):
    with open(MOVES_FILE, encoding='utf-8') as f:
        for _code, _moves in json.load(f).items():
            BRANCHES[_code].update(_moves)

SEMESTER = 4
TOTAL_STUDENTS = sum(
    b['end_roll'] - b['start_roll'] + 1
    - len(b.get('exclude_rolls', ())) + len(b.get('extra_enrollments', ()))
    for b in BRANCHES.values()
)


def generate_enrollment_numbers(branch_code=None):
    """
    Generate enrollment numbers.

    Args:
        branch_code: Optional. One of the BRANCHES keys, such as 'BTAD'.
                     If None, generates for all branches.

    Returns:
        List of tuples: (enrollment_number, branch_name, branch_short_name)
    """
    enrollments = []

    if branch_code:
        branches_to_process = {branch_code: BRANCHES[branch_code]}
    else:
        branches_to_process = BRANCHES

    for code, info in branches_to_process.items():
        for roll in range(info['start_roll'], info['end_roll'] + 1):
            if roll in info.get('exclude_rolls', ()):
                continue
            enrollment = f"{info['prefix']}{roll:03d}"
            enrollments.append((enrollment, info['name'], info['short_name']))
        for enrollment in info.get('extra_enrollments', ()):
            enrollments.append((enrollment, info['name'], info['short_name']))

    return enrollments


def get_branch_info(enrollment_number):
    """
    Extract branch information from an enrollment number.

    Args:
        enrollment_number: e.g., 'BTAD24O1001'

    Returns:
        Dict with branch info, or None if not recognized.
    """
    for code, info in BRANCHES.items():
        if enrollment_number in info.get('extra_enrollments', ()):
            return info
    for code, info in BRANCHES.items():
        if enrollment_number.startswith(info['prefix']):
            return info
    return None


if __name__ == "__main__":
    print("=" * 60)
    print("Enrollment Number Generator")
    print("=" * 60)

    all_enrollments = generate_enrollment_numbers()

    print(f"\nTotal students: {len(all_enrollments)}")
    print(f"Semester: {SEMESTER}")
    print()

    for code, info in BRANCHES.items():
        branch_enrollments = generate_enrollment_numbers(code)
        print(f"  {info['name']} ({code}):")
        print(f"    Range: {branch_enrollments[0][0]} -> {branch_enrollments[-1][0]}")
        print(f"    Count: {len(branch_enrollments)}")
    print()

    # Show first and last 3
    print("First 3:", [e[0] for e in all_enrollments[:3]])
    print("Last 3: ", [e[0] for e in all_enrollments[-3:]])
