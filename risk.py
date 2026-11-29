from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models import Asset, RiskHistory
from app.risk_logic import calculate_risk

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/assess-risk")
def assess_risk(asset_data: dict, db: Session = Depends(get_db)):

    score, level = calculate_risk(asset_data)

    new_asset = Asset(
        name=asset_data["name"],
        city=asset_data["city"],
        asset_type=asset_data["asset_type"],
        age=asset_data["age"],
        usage_level=asset_data.get("usage_level"),
        flood_prone=asset_data.get("flood_prone"),
        rain_level=asset_data.get("rain_level"),
        risk_score=score,
        risk_level=level
    )

    db.add(new_asset)
    db.commit()

    history = RiskHistory(
        asset_id=new_asset.id,
        risk_score=score,
        risk_level=level
    )

    db.add(history)
    db.commit()

    return {
        "riskScore": score,
        "riskLevel": level,
        "message": "Asset saved successfully"
    }