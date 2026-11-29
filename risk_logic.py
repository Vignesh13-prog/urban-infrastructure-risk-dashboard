def calculate_risk(data):
    score = 0

    if data["age"] > 40:
        score += 35
    elif data["age"] > 20:
        score += 20

    if data.get("usage_level") == "high":
        score += 25

    if data.get("flood_prone"):
        score += 15

    if data.get("rain_level", 0) > 800:
        score += 25

    if score >= 75:
        level = "Critical"
    elif score >= 50:
        level = "High"
    elif score >= 30:
        level = "Medium"
    else:
        level = "Low"

    return min(score, 100), level