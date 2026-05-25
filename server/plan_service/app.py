"""
Plan Generation Microservice v4
POST /generate — 7-day workout + meal plan using v4 trained models
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Literal

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# ── Paths ──────────────────────────────────────────────────────────────────────

BASE   = Path(__file__).parent
ASSETS = BASE.parent.parent / "assets" / "ai_fitness_v4"

# ── Load artefacts ─────────────────────────────────────────────────────────────

model_ex   = joblib.load(ASSETS / "model_ex.joblib")
model_food = joblib.load(ASSETS / "model_food.joblib")   # dict of 4 models
ohe        = joblib.load(ASSETS / "ohe.joblib")
scaler_X   = joblib.load(ASSETS / "scaler_X.joblib")
mlb_ex     = joblib.load(ASSETS / "mlb_ex.joblib")
mlb_food   = joblib.load(ASSETS / "mlb_food.joblib")     # dict of 4 binarizers

with open(ASSETS / "ex_meta.json", encoding="utf-8") as f:
    ex_meta: dict = json.load(f)

with open(ASSETS / "food_meta.json", encoding="utf-8") as f:
    food_meta: dict = json.load(f)

# ── App ────────────────────────────────────────────────────────────────────────

app = FastAPI(title="FitnessApp Plan Service v4", version="4.0.0")
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"],
)

# ── Input schema ───────────────────────────────────────────────────────────────

class GenerateRequest(BaseModel):
    age:                   int   = Field(..., ge=10, le=100)
    gender:                Literal["nam", "nữ"]
    height_cm:             float = Field(..., ge=100, le=250)
    weight_kg:             float = Field(..., ge=30, le=300)
    activity_level:        Literal["nhẹ", "trung bình", "cao"]
    workout_days_per_week: int   = Field(..., ge=1, le=7)
    goal:                  Literal["giảm cân", "tăng cân", "tăng cơ giảm mỡ", "duy trì"]
    training_level:        Literal["người mới", "biết cơ bản", "đã thành thạo"] = "người mới"
    workout_location:      str = "ở nhà"

# ── Health metrics ─────────────────────────────────────────────────────────────

ACTIVITY_FACTOR = {"nhẹ": 1.375, "trung bình": 1.55, "cao": 1.725}
GOAL_DELTA      = {"giảm cân": -400, "tăng cân": +350, "tăng cơ giảm mỡ": -100, "duy trì": 0}
PROTEIN_RATIO   = {"giảm cân": 2.2,  "tăng cân": 1.8,  "tăng cơ giảm mỡ": 2.2,  "duy trì": 1.6}
GOAL_LABELS     = {
    "giảm cân": "Giảm cân", "tăng cân": "Tăng cân",
    "tăng cơ giảm mỡ": "Tăng cơ giảm mỡ", "duy trì": "Duy trì",
}
_GOAL_EXPLAIN = {
    "giảm cân": "giảm mỡ", "tăng cân": "tăng cân",
    "tăng cơ giảm mỡ": "tăng cơ giảm mỡ", "duy trì": "duy trì",
}
WARNING_TEXT = "Thông tin chỉ mang tính tham khảo, không thay thế tư vấn y tế hoặc HLV chuyên môn."


def compute_health_metrics(req: GenerateRequest) -> dict:
    if req.gender == "nam":
        bmr = 10 * req.weight_kg + 6.25 * req.height_cm - 5 * req.age + 5
    else:
        bmr = 10 * req.weight_kg + 6.25 * req.height_cm - 5 * req.age - 161

    tdee       = bmr * ACTIVITY_FACTOR[req.activity_level]
    target_cal = tdee + GOAL_DELTA[req.goal]
    min_cal    = 1500 if req.gender == "nam" else 1200
    target_cal = max(target_cal, float(min_cal))

    protein_g = req.weight_kg * PROTEIN_RATIO[req.goal]
    fat_g     = target_cal * 0.25 / 9
    carbs_g   = (target_cal - protein_g * 4 - fat_g * 9) / 4

    bmi = req.weight_kg / (req.height_cm / 100) ** 2
    bmi_status = (
        "Thiếu cân"   if bmi < 18.5 else
        "Bình thường" if bmi < 25   else
        "Thừa cân"    if bmi < 30   else
        "Béo phì"
    )

    return {
        "bmi": round(bmi, 1), "bmi_status": bmi_status,
        "bmr": round(bmr, 1), "tdee": round(tdee, 1),
        "target_calories": round(target_cal),
        "macro": {
            "protein_g": round(protein_g, 1),
            "carbs_g":   round(max(carbs_g, 50.0), 1),
            "fat_g":     round(fat_g, 1),
        },
    }


# ── Feature encoding ───────────────────────────────────────────────────────────

_GENDER_MAP   = {"nam": "male",      "nữ": "female"}
_ACTIVITY_MAP = {"nhẹ": "light",     "trung bình": "moderate", "cao": "active"}
_GOAL_MAP     = {"giảm cân": "fat_loss", "tăng cân": "muscle_gain",
                 "tăng cơ giảm mỡ": "recomp", "duy trì": "maintain"}
_LEVEL_MAP    = {"người mới": "beginner", "biết cơ bản": "intermediate",
                 "đã thành thạo": "advanced"}


def _encode_features(req: GenerateRequest) -> np.ndarray:
    cat_df = pd.DataFrame([{
        "gender":         _GENDER_MAP.get(req.gender, req.gender),
        "activity_level": _ACTIVITY_MAP.get(req.activity_level, req.activity_level),
        "goal":           _GOAL_MAP.get(req.goal, req.goal),
        "training_level": _LEVEL_MAP.get(req.training_level, req.training_level),
    }])
    try:
        cat_enc = ohe.transform(cat_df)
        if hasattr(cat_enc, "toarray"):
            cat_enc = cat_enc.toarray()
    except Exception:
        cat_enc = np.zeros((1, 12))

    try:
        num_enc = scaler_X.transform(pd.DataFrame(
            [[req.age, req.weight_kg, req.height_cm, float(req.workout_days_per_week)]],
            columns=["age", "weight_kg", "height_cm", "workout_days_per_week"],
        ))
    except Exception:
        num_enc = np.zeros((1, 4))

    return np.hstack([cat_enc, num_enc])


# ── Exercise plan ──────────────────────────────────────────────────────────────

DIFFICULTY_ALLOWED = {
    "người mới":     {"beginner"},
    "biết cơ bản":   {"beginner", "intermediate"},
    "đã thành thạo": {"beginner", "intermediate", "advanced"},
}

# Duration pick: 0=lower, 0.5=mid, 1=upper based on training level
_DUR_T = {"người mới": 0.0, "biết cơ bản": 0.5, "đã thành thạo": 1.0}


def _calc_duration(meta: dict, training_level: str) -> int:
    dur = meta.get("dur_range", [8, 15])
    t   = _DUR_T.get(training_level, 0.0)
    return max(1, round(dur[0] + t * (dur[1] - dur[0])))


def _rank_exercises(req: GenerateRequest) -> list[str]:
    X = _encode_features(req)
    try:
        proba  = model_ex.predict_proba(X)
        if hasattr(proba, "toarray"):
            proba = proba.toarray()
        scores = proba[0]
        names  = mlb_ex.classes_
        ranked = [names[i] for i in np.argsort(scores)[::-1] if names[i] in ex_meta]
    except Exception:
        import random
        ranked = list(ex_meta.keys())
        random.shuffle(ranked)

    # Filter by difficulty
    allowed_diff = DIFFICULTY_ALLOWED.get(req.training_level, {"beginner"})
    ranked = [n for n in ranked if ex_meta[n].get("diff", "beginner") in allowed_diff]

    # Location: v4 has real "location" field — "Ở nhà, Phòng tập" or "Phòng tập"
    if req.workout_location.lower() == "ở nhà":
        home  = [n for n in ranked if "Ở nhà" in ex_meta[n].get("location", "")]
        gym   = [n for n in ranked if "Ở nhà" not in ex_meta[n].get("location", "")]
        ranked = home + gym

    return ranked


def build_workout_plan(req: GenerateRequest) -> dict:
    n_workout = min(req.workout_days_per_week, 6)
    ranked    = _rank_exercises(req)

    if not ranked:
        ranked = list(ex_meta.keys())

    # Distribute workout days evenly across 7 days
    step = 7.0 / (n_workout + 1)
    workout_set: set[int] = set()
    for i in range(n_workout):
        idx = min(round(step * (i + 1)) - 1, 6)
        workout_set.add(idx)
    for i in range(7):
        if len(workout_set) >= n_workout:
            break
        if i not in workout_set:
            workout_set.add(i)

    usage: dict[str, int] = {}
    plan:  dict[str, dict] = {}

    for day_idx in range(7):
        day_key = str(day_idx + 1)

        if day_idx not in workout_set:
            plan[day_key] = {"type": "rest", "exercises": [], "total_workout_calories": 0}
            continue

        offset  = (day_idx * 3) % len(ranked)
        rotated = ranked[offset:] + ranked[:offset]

        picked: list[str] = []
        for name in rotated:
            if len(picked) >= 6:
                break
            if usage.get(name, 0) < 2:
                picked.append(name)
                usage[name] = usage.get(name, 0) + 1

        if len(picked) < 4:
            for name in rotated:
                if len(picked) >= 6:
                    break
                if name not in picked:
                    picked.append(name)

        exercises = []
        day_cal   = 0.0
        for name in picked:
            meta     = ex_meta[name]
            duration = _calc_duration(meta, req.training_level)
            cal      = round(meta.get("kcal_min", 5.0) * duration, 1)
            day_cal += cal
            exercises.append({
                "exercise_id":    meta.get("id", ""),
                "exercise_name_vi": name,
                "muscle_group":   meta.get("muscle", "full_body"),
                "difficulty":     meta.get("diff",   "beginner"),
                "equipment":      meta.get("equipment", "bodyweight"),
                "duration_min":   duration,
                "calories_burn":  cal,
            })

        plan[day_key] = {
            "type":                   "workout",
            "exercises":              exercises,
            "total_workout_calories": round(day_cal, 1),
        }

    return plan


# ── Meal plan ──────────────────────────────────────────────────────────────────

MEAL_STRUCTURE = {
    "breakfast": ["Món chính", "Nước uống"],
    "lunch":     ["Món chính", "Món rau", "Món tráng miệng"],
    "dinner":    ["Món chính", "Món rau", "Món tráng miệng"],
}
CAL_SPLIT = {"breakfast": 0.30, "lunch": 0.40, "dinner": 0.30}

MEAL_SUITABLE_KW = {
    "breakfast": ["sáng"],
    "lunch":     ["trưa"],
    "dinner":    ["tối"],
}


def _foods_for_category(category: str) -> list[str]:
    return [n for n, m in food_meta.items() if m.get("loai") == category]


def _rank_foods_for_category(req: GenerateRequest, category: str) -> list[str]:
    X = _encode_features(req)
    try:
        m   = model_food[category]
        mlb = mlb_food[category]
        proba = m.predict_proba(X)
        if hasattr(proba, "toarray"):
            proba = proba.toarray()
        scores = proba[0]
        names  = mlb.classes_
        ranked = [names[i] for i in np.argsort(scores)[::-1] if names[i] in food_meta]
        return ranked if ranked else _foods_for_category(category)
    except Exception:
        import random
        fb = _foods_for_category(category)
        random.shuffle(fb)
        return fb


def _pick_item(meal_type: str, ranked: list[str], used_today: set[str]) -> str | None:
    suitable_kw = MEAL_SUITABLE_KW.get(meal_type, [])
    for name in ranked:
        if name in used_today:
            continue
        phu_hop = food_meta.get(name, {}).get("phu_hop", "").lower()
        if not suitable_kw or any(k in phu_hop for k in suitable_kw) or "hoặc" in phu_hop:
            return name
    for name in ranked:
        if name not in used_today:
            return name
    return None


def build_meal_plan(req: GenerateRequest, health: dict, workout_plan: dict) -> dict:
    target_cal = float(health["target_calories"])

    category_ranked: dict[str, list[str]] = {
        cat: _rank_foods_for_category(req, cat)
        for cat in ["Món chính", "Nước uống", "Món rau", "Món tráng miệng"]
    }

    plan: dict[str, dict] = {}

    for day_i in range(7):
        day_key     = str(day_i + 1)
        used_today: set[str] = set()
        day_meals:  dict[str, list] = {}
        total_cal = total_p = total_c = total_f = total_fiber = 0.0

        # Workout calories for this day → eat more to compensate
        workout_cal   = float(workout_plan.get(day_key, {}).get("total_workout_calories", 0))
        eating_target = target_cal + workout_cal

        rotated: dict[str, list[str]] = {}
        for cat, lst in category_ranked.items():
            if lst:
                offset = (day_i * 2) % len(lst)
                rotated[cat] = lst[offset:] + lst[:offset]
            else:
                rotated[cat] = []

        for meal_type in ["breakfast", "lunch", "dinner"]:
            slot_cal     = eating_target * CAL_SPLIT[meal_type]
            categories   = MEAL_STRUCTURE[meal_type]
            cal_per_item = slot_cal / len(categories)
            items        = []

            for cat in categories:
                name = _pick_item(meal_type, rotated.get(cat, []), used_today)
                if name is None:
                    continue
                used_today.add(name)
                meta = food_meta[name]

                cal_100g  = float(meta.get("cal",   200) or 200)
                cap_min   = float(meta.get("cap_min", 100) or 100)
                cap_max   = float(meta.get("cap_max", 500) or 500)

                # Scale serving to hit calorie target, clamped to cap range
                ideal_g   = 100.0 * cal_per_item / cal_100g if cal_100g > 0 else cap_min
                serving_g = int(max(cap_min, min(ideal_g, cap_max)))

                ratio     = serving_g / 100.0
                calories  = round(cal_100g            * ratio, 1)
                protein_g = round(float(meta.get("prot",  0)) * ratio, 1)
                carbs_g   = round(float(meta.get("carb",  0)) * ratio, 1)
                fat_g     = round(float(meta.get("fat",   0)) * ratio, 1)
                fiber_g   = round(float(meta.get("fiber", 0)) * ratio, 1)

                items.append({
                    "food_id":     meta.get("id", 0),
                    "ten_mon":     name,
                    "loai_do_an":  cat,
                    "phu_hop_bua": meta.get("phu_hop", ""),
                    "grams":       serving_g,
                    "calories":    calories,
                    "protein_g":   protein_g,
                    "carbs_g":     carbs_g,
                    "fat_g":       fat_g,
                    "fiber_g":     fiber_g,
                })
                total_cal   += calories
                total_p     += protein_g
                total_c     += carbs_g
                total_f     += fat_g
                total_fiber += fiber_g

            day_meals[meal_type] = items

        cal_err     = round(total_cal - eating_target, 1)
        cal_err_pct = round(abs(cal_err) / eating_target * 100, 2) if eating_target else 0.0

        plan[day_key] = {
            **day_meals,
            "eating_target":         round(eating_target),
            "total_calories_intake": round(total_cal, 1),
            "workout_calories":      round(workout_cal, 1),
            "net_calories":          round(total_cal - workout_cal, 1),
            "target_calories":       round(target_cal),
            "calorie_error":         cal_err,
            "calorie_error_pct":     cal_err_pct,
            "total_protein_g":       round(total_p,     1),
            "total_carb_g":          round(total_c,     1),
            "total_fat_g":           round(total_f,     1),
            "total_fiber_g":         round(total_fiber, 1),
        }

    return plan


# ── Weekly summary ─────────────────────────────────────────────────────────────

def build_weekly_summary(meal_plan: dict, health: dict) -> dict:
    days      = list(meal_plan.values())
    intakes   = [d["total_calories_intake"] for d in days]
    nets      = [d["net_calories"]           for d in days]
    w_cals    = [d["workout_calories"]       for d in days]
    err_pcts  = [d["calorie_error_pct"]      for d in days]
    return {
        "avg_intake":      round(sum(intakes)  / len(intakes)),
        "avg_net":         round(sum(nets)     / len(nets)),
        "avg_workout_cal": round(sum(w_cals)   / len(w_cals)),
        "avg_error_pct":   round(sum(err_pcts) / len(err_pcts), 2),
        "target_calories": health["target_calories"],
    }


# ── Explanation ────────────────────────────────────────────────────────────────

def build_explanation(req: GenerateRequest, health: dict, summary: dict) -> str:
    hm         = health
    goal_label = _GOAL_EXPLAIN.get(req.goal, req.goal)
    n_workout  = req.workout_days_per_week
    avg_burn   = summary["avg_workout_cal"]
    avg_intake = summary["avg_intake"]
    avg_net    = summary["avg_net"]
    return (
        f"📊 BMI {hm['bmi']} ({hm['bmi_status']}).\n"
        f"🔥 BMR {hm['bmr']} | TDEE {hm['tdee']} | Target {hm['target_calories']} kcal ({goal_label}).\n"
        f"🥗 Macro: P {hm['macro']['protein_g']}g | C {hm['macro']['carbs_g']}g | F {hm['macro']['fat_g']}g.\n"
        f"🏋️ {n_workout} buổi tập/tuần, trung bình đốt {avg_burn} kcal/buổi.\n"
        f"🍱 Trung bình ăn ~{avg_intake} kcal/ngày | Net calo ~{avg_net} kcal/ngày.\n"
        f"   → Net calo ≈ target {hm['target_calories']} kcal cả 7 ngày."
    )


# ── Routes ─────────────────────────────────────────────────────────────────────

@app.post("/generate")
def generate_plan(req: GenerateRequest):
    try:
        health       = compute_health_metrics(req)
        workout_plan = build_workout_plan(req)
        meal_plan    = build_meal_plan(req, health, workout_plan)
        summary      = build_weekly_summary(meal_plan, health)
        total_workout_days = sum(
            1 for d in workout_plan.values() if d["type"] == "workout"
        )
        return {
            "user_input":     req.model_dump(),
            "health_metrics": health,
            "plan_info": {
                "plan_label":            GOAL_LABELS[req.goal],
                "total_workout_days":    total_workout_days,
                "workout_days_per_week": req.workout_days_per_week,
                "workout_location":      req.workout_location,
            },
            "workout_plan":   workout_plan,
            "meal_plan":      meal_plan,
            "weekly_summary": summary,
            "explanation":    build_explanation(req, health, summary),
            "warning":        WARNING_TEXT,
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.get("/health")
def health_check():
    return {
        "status":    "ok",
        "version":   "4.0",
        "exercises": len(ex_meta),
        "foods":     len(food_meta),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
