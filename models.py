from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Asset(Base):
    __tablename__ = "assets"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    city = Column(String)
    asset_type = Column(String)
    age = Column(Integer)
    usage_level = Column(String)
    flood_prone = Column(Boolean)
    rain_level = Column(String)
    risk_score = Column(Float)
    risk_level = Column(String)

    history = relationship("RiskHistory", back_populates="asset")


class RiskHistory(Base):
    __tablename__ = "risk_history"

    id = Column(Integer, primary_key=True, index=True)
    asset_id = Column(Integer, ForeignKey("assets.id"))
    risk_score = Column(Float)
    risk_level = Column(String)

    asset = relationship("Asset", back_populates="history")