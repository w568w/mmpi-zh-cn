# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "openpyxl==3.1.5",
# ]
# ///

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from openpyxl import load_workbook
from openpyxl.worksheet.worksheet import Worksheet

ROOT = Path(__file__).resolve().parent
DEFAULT_SOURCE = ROOT / "data/source/MMPI(update).xlsx"
DEFAULT_OUTPUT = ROOT / "data/generated/mmpi.zh-CN.v1.json"

QUESTION_FIRST_ROW = 4
QUESTION_LAST_ROW = 569

SCALE_DEFINITIONS = [
    ("q", "Q", "validity", ("T",)),
    ("l", "L", "validity", ("U",)),
    ("f", "F", "validity", ("V",)),
    ("k", "K", "validity", ("W",)),
    ("hs", "Hs", "clinical", ("X",)),
    ("d", "D", "clinical", ("Y",)),
    ("hy", "Hy", "clinical", ("Z",)),
    ("pd", "Pd", "clinical", ("AA",)),
    ("mf", "Mf", "clinical", ("AB", "AC")),
    ("pa", "Pa", "clinical", ("AD",)),
    ("pt", "Pt", "clinical", ("AE",)),
    ("sc", "Sc", "clinical", ("AF",)),
    ("ma", "Ma", "clinical", ("AG",)),
    ("si", "Si", "clinical", ("AH",)),
    ("mas", "MAS", "supplemental", ("AI",)),
    ("dy", "Dy", "supplemental", ("AJ",)),
    ("do", "Do", "supplemental", ("AK",)),
    ("re", "Re", "supplemental", ("AL",)),
    ("cn", "Cn", "supplemental", ("AM",)),
]
COMMON_SCALE_IDS = [row[0] for row in SCALE_DEFINITIONS if row[2] != "supplemental"]
SUPPLEMENTAL_SCALE_IDS = [row[0] for row in SCALE_DEFINITIONS if row[2] == "supplemental"]

SOURCE_SCORING_HEADERS = {
    "T": "Q",
    "U": "L",
    "V": "F",
    "W": "K",
    "X": "Hs",
    "Y": "D",
    "Z": "Hy",
    "AA": "Pd",
    "AB": "Mf-m",
    "AC": "Mf-f",
    "AD": "Pa",
    "AE": "Pt",
    "AF": "Sc",
    "AG": "Ma",
    "AH": "Si",
    "AI": "MAS",
    "AJ": "Dy",
    "AK": "Do",
    "AL": "Re",
    "AM": "Cn",
}

STANDARD_SCORE_COLUMNS = {
    "T": "AR",
    "U": "AS",
    "V": "AT",
    "W": "AU",
    "X": "AV",
    "Y": "AW",
    "Z": "AX",
    "AA": "AY",
    "AB": "AZ",
    "AD": "BA",
    "AE": "BB",
    "AF": "BC",
    "AG": "BD",
    "AH": "BE",
    "AI": "BF",
    "AJ": "BG",
    "AK": "BH",
    "AL": "BI",
    "AM": "BJ",
}

NORM_SCALE_IDS = COMMON_SCALE_IDS + SUPPLEMENTAL_SCALE_IDS
SOURCE_NORM_HEADERS = [
    "Mf`" if scale_id == "mf" else label
    for scale_id, label, _, _ in SCALE_DEFINITIONS
]
AGE_RANGES = [(16, 25), (26, 35), (36, 45), (46, 55)]
NORM_GROUPS = [
    {
        "gender": gender,
        "source_row": first_row + index * 2,
        "age_minimum": minimum,
        "age_maximum": maximum,
    }
    for gender, first_row in (("male", 3), ("female", 11))
    for index, (minimum, maximum) in enumerate(AGE_RANGES)
]

RAW_SCORE_ADJUSTMENTS = {
    "hs": {"factor": 0.5, "rounding_decimal_places": 2},
    "pd": {"factor": 0.4, "rounding_decimal_places": 2},
    "pt": {"factor": 1.0},
    "sc": {"factor": 1.0},
    "ma": {"factor": 0.2, "rounding_decimal_places": 2},
}


class ExtractionError(ValueError):
    pass


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ExtractionError(message)


def extract_questions(ws: Worksheet) -> list[dict[str, Any]]:
    questions: list[dict[str, Any]] = []
    for row in range(QUESTION_FIRST_ROW, QUESTION_LAST_ROW + 1):
        question_id = ws.cell(row, 1).value
        text = ws.cell(row, 2).value
        expected_id = row - QUESTION_FIRST_ROW + 1
        require(question_id == expected_id, f"Unexpected question ID at row {row}")
        require(
            isinstance(text, str) and text.strip() == text and text,
            f"Invalid question text at row {row}",
        )
        questions.append({"id": question_id, "text": text})

    return questions


def extract_keyed_answers(ws: Worksheet, column: str) -> list[dict[str, int]]:
    keys: list[dict[str, int]] = []
    for row in range(QUESTION_FIRST_ROW, QUESTION_LAST_ROW + 1):
        formula = ws[f"{column}{row}"].value
        if formula is None:
            continue

        false_key = f"=IF(ISBLANK(C{row}),0,IF(C{row}=0,1,0))"
        true_key = f"=IF(ISBLANK(C{row}),0,IF(C{row}=1,1,0))"
        if formula == false_key:
            answer = 0
        elif formula == true_key:
            answer = 1
        else:
            raise ExtractionError(
                f"Unexpected scoring formula in {column}{row}: {formula!r}"
            )

        keys.append({"question_id": row - QUESTION_FIRST_ROW + 1, "answer": answer})

    require(keys, f"No scoring keys found in column {column}")
    return keys


def extract_scales(ws: Worksheet) -> list[dict[str, Any]]:
    for column, expected_header in SOURCE_SCORING_HEADERS.items():
        require(
            ws[f"{column}570"].value == expected_header,
            f"Unexpected header in {column}570",
        )

    for row in range(QUESTION_FIRST_ROW, QUESTION_LAST_ROW + 1):
        expected = f"=IF(ISBLANK(C{row}),1,0)"
        require(
            ws[f"T{row}"].value == expected, f"Unexpected unanswered formula in T{row}"
        )

    scales: list[dict[str, Any]] = []
    for scale_id, label, category, columns in SCALE_DEFINITIONS:
        scale: dict[str, Any] = {
            "id": scale_id,
            "label": label,
            "category": category,
            "applicable_forms": ["399", "566"]
            if scale_id in COMMON_SCALE_IDS
            else ["566"],
        }

        if scale_id == "q":
            scale["scoring"] = {
                "method": "unanswered_count",
                "question_scope": "selected_form",
            }
            scale["standard_score_direction"] = "ascending"
        elif scale_id == "mf":
            scale["scoring"] = {
                "method": "gender_keyed_answers",
                "keys_by_gender": {
                    "male": extract_keyed_answers(ws, "AB"),
                    "female": extract_keyed_answers(ws, "AC"),
                },
            }
            scale["standard_score_direction_by_gender"] = {
                "male": "ascending",
                "female": "descending",
            }
        else:
            scale["scoring"] = {
                "method": "keyed_answers",
                "keys": extract_keyed_answers(ws, columns[0]),
            }
            scale["standard_score_direction"] = "ascending"

        if scale_id in RAW_SCORE_ADJUSTMENTS:
            scale["raw_score_adjustment"] = {
                "method": "add_scaled_score",
                "source_scale_id": "k",
                **RAW_SCORE_ADJUSTMENTS[scale_id],
            }

        scales.append(scale)

    common_scales = [scale for scale in scales if scale["id"] in COMMON_SCALE_IDS]
    for scale in common_scales:
        scoring = scale["scoring"]
        if scoring["method"] == "unanswered_count":
            continue
        key_groups = (
            scoring["keys_by_gender"].values()
            if scoring["method"] == "gender_keyed_answers"
            else [scoring["keys"]]
        )
        for keys in key_groups:
            require(
                all(key["question_id"] <= 399 for key in keys),
                f"Scale {scale['id']} unexpectedly uses questions after 399",
            )

    return scales


def extract_norms(ws: Worksheet) -> list[dict[str, Any]]:
    headers = [ws.cell(2, column).value for column in range(44, 63)]
    require(headers == SOURCE_NORM_HEADERS, "Unexpected norm scale headers")

    norms: list[dict[str, Any]] = []
    for group in NORM_GROUPS:
        mean_row = group["source_row"]
        standard_deviation_row = mean_row + 1
        expected_gender = "男" if mean_row == 3 else "女" if mean_row == 11 else None
        expected_age_range = f"{group['age_minimum']}\n{group['age_maximum']}"
        require(
            ws.cell(mean_row, 41).value == expected_gender,
            f"Unexpected gender label at row {mean_row}",
        )
        require(
            ws.cell(mean_row, 42).value == expected_age_range,
            f"Unexpected age range at row {mean_row}",
        )
        require(
            ws.cell(mean_row, 43).value == "M", f"Missing mean marker at row {mean_row}"
        )
        require(
            ws.cell(standard_deviation_row, 43).value == "SD",
            f"Missing standard-deviation marker at row {standard_deviation_row}",
        )

        statistics: dict[str, dict[str, float]] = {}
        for column, scale_id in zip(range(44, 63), NORM_SCALE_IDS, strict=True):
            mean = ws.cell(mean_row, column).value
            standard_deviation = ws.cell(standard_deviation_row, column).value
            require(isinstance(mean, (int, float)), f"Invalid mean at row {mean_row}")
            require(
                isinstance(standard_deviation, (int, float)) and standard_deviation > 0,
                f"Invalid standard deviation at row {standard_deviation_row}",
            )
            statistics[scale_id] = {
                "mean": float(mean),
                "standard_deviation": float(standard_deviation),
            }

        norms.append(
            {
                "gender": group["gender"],
                "age_range": {
                    "minimum": group["age_minimum"],
                    "maximum": group["age_maximum"],
                },
                "statistics": statistics,
            }
        )

    return norms


def validate_calculation_rules(ws: Worksheet) -> None:
    expected_formulas = {
        "Z2": '=IF(E5="男",1,0)',
        "T571": "=IF($D$8=399,SUM(T4:T402),SUM(T4:T569))",
        "W572": "=ROUND(0.5*$W$571,2)",
        "AB572": "=IF(Z2=1,AB571,AC571)",
        "W573": "=ROUND(0.4*$W$571,2)",
        "W574": "=ROUND(0.2*$W$571,2)",
        "X576": "=X571+W572",
        "AA576": "=AA571+W573",
        "AE576": "=AE571+W571",
        "AF576": "=AF571+W571",
        "AG576": "=AG571+W574",
        "AB581": "=IF(Z2=1,AB580+50,50-AB580)",
    }
    for coordinate, expected in expected_formulas.items():
        require(
            ws[coordinate].value == expected,
            f"Unexpected calculation formula in {coordinate}",
        )

    for column in [
        "U",
        "V",
        "W",
        "X",
        "Y",
        "Z",
        "AA",
        "AB",
        "AC",
        "AD",
        "AE",
        "AF",
        "AG",
        "AH",
    ]:
        expected = f"=SUM({column}4:{column}402)"
        require(
            ws[f"{column}571"].value == expected,
            f"Unexpected raw-score formula in {column}571",
        )

    for column in ["AI", "AJ", "AK", "AL", "AM"]:
        expected = f"=SUM({column}4:{column}569)"
        require(
            ws[f"{column}571"].value == expected,
            f"Unexpected raw-score formula in {column}571",
        )

    for score_column, norm_column in STANDARD_SCORE_COLUMNS.items():
        expected_mean = (
            f"=IF($Z$2=1,IF($F$5<=25,{norm_column}3,"
            f"IF($F$5<=35,{norm_column}5,IF($F$5<=45,{norm_column}7,{norm_column}9))),"
            f"IF($F$5<=25,{norm_column}11,IF($F$5<=35,{norm_column}13,"
            f"IF($F$5<=45,{norm_column}15,{norm_column}17))))"
        )
        expected_standard_deviation = (
            f"=IF($Z$2=1,IF($F$5<=25,{norm_column}4,"
            f"IF($F$5<=35,{norm_column}6,IF($F$5<=45,{norm_column}8,{norm_column}10))),"
            f"IF($F$5<=25,{norm_column}12,IF($F$5<=35,{norm_column}14,"
            f"IF($F$5<=45,{norm_column}16,{norm_column}18))))"
        )
        require(
            ws[f"{score_column}577"].value == expected_mean,
            f"Unexpected norm-mean formula in {score_column}577",
        )
        require(
            ws[f"{score_column}578"].value == expected_standard_deviation,
            f"Unexpected norm-standard-deviation formula in {score_column}578",
        )

        if score_column in {"AI", "AJ", "AK", "AL", "AM"}:
            expected_scaled_delta = (
                f'=IF($D$8=399,"/",10*({score_column}576-{score_column}577))'
            )
            expected_rounded_delta = (
                f'=IF($D$8=399,"/",ROUND({score_column}579/{score_column}578,2))'
            )
            expected_t_score = f'=IF($D$8=399,"/",{score_column}580+50)'
        else:
            expected_scaled_delta = f"=10*({score_column}576-{score_column}577)"
            expected_rounded_delta = f"=ROUND({score_column}579/{score_column}578,2)"
            expected_t_score = f"={score_column}580+50"

        require(
            ws[f"{score_column}579"].value == expected_scaled_delta,
            f"Unexpected scaled-delta formula in {score_column}579",
        )
        require(
            ws[f"{score_column}580"].value == expected_rounded_delta,
            f"Unexpected rounded-delta formula in {score_column}580",
        )
        if score_column != "AB":
            require(
                ws[f"{score_column}581"].value == expected_t_score,
                f"Unexpected T-score formula in {score_column}581",
            )


def extract(source_path: Path) -> dict[str, Any]:
    require(source_path.is_file(), f"Source workbook does not exist: {source_path}")
    workbook = load_workbook(source_path, data_only=False, read_only=False)
    require("MMPI" in workbook.sheetnames, "Worksheet MMPI is missing")
    worksheet = workbook["MMPI"]

    require(
        worksheet["A1"].value == "明尼苏达多相个性测查表(MMPI)",
        "Unexpected workbook title",
    )
    validate_calculation_rules(worksheet)

    questions = extract_questions(worksheet)
    scales = extract_scales(worksheet)
    norms = extract_norms(worksheet)

    return {
        "schema_version": 1,
        "data_version": "2026-07-29",
        "instrument": {
            "id": "mmpi",
            "title": "明尼苏达多相个性测查表(MMPI)",
            "locale": "zh-CN",
            "supported_age_range": {"minimum": 16, "maximum": 55},
            "answer_options": [
                {"value": 1, "meaning": "true"},
                {"value": 0, "meaning": "false"},
                {"value": None, "meaning": "unanswered"},
            ],
            "respondent_fields": [
                {
                    "id": "age",
                    "type": "integer",
                    "required_for_scoring": True,
                    "minimum": 16,
                    "maximum": 55,
                },
                {
                    "id": "gender",
                    "type": "enum",
                    "required_for_scoring": True,
                    "values": ["male", "female"],
                },
            ],
        },
        "forms": [
            {
                "id": str(question_count),
                "question_count": question_count,
                "question_id_range": {"minimum": 1, "maximum": question_count},
                "scale_ids": COMMON_SCALE_IDS
                + (SUPPLEMENTAL_SCALE_IDS if question_count == 566 else []),
            }
            for question_count in (399, 566)
        ],
        "questions": questions,
        "scales": scales,
        "standard_score": {
            "method": "t_score",
            "center": 50,
            "scale": 10,
            "calculation": [
                {
                    "operation": "subtract",
                    "left": "adjusted_raw_score",
                    "right": "norm_mean",
                },
                {"operation": "multiply", "value_from": "scale"},
                {"operation": "divide", "right": "norm_standard_deviation"},
                {"operation": "round", "decimal_places": 2},
                {
                    "operation": "apply_direction",
                    "multipliers": {"ascending": 1, "descending": -1},
                },
                {"operation": "add", "value_from": "center"},
            ],
        },
        "norms": norms,
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Extract MMPI questions and scoring data"
    )
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    data = extract(args.source)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(
        f"Wrote {args.output}: "
        f"{len(data['questions'])} questions, "
        f"{len(data['scales'])} scales, {len(data['norms'])} norm groups"
    )


if __name__ == "__main__":
    main()
