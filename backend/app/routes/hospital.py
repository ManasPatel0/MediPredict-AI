from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database.database import get_db
from app.models.prediction import Prediction
from app.models.user import User
from app.schemas.hospital import (
    HospitalRouteResponse,
    HospitalSearchCenter,
    HospitalSearchResponse,
)
from app.services.hospital_service import (
    HospitalLookupError,
    LocationNotFoundError,
    find_nearby_hospitals,
    geocode_location,
    get_hospital_route,
)

router = APIRouter(tags=["Hospital Recommendations"])


@router.get("/hospitals/nearby", response_model=HospitalSearchResponse)
def get_nearby_hospitals(
    location: Optional[str] = Query(
        default=None, description="City, neighborhood, or postal address"
    ),
    lat: Optional[float] = Query(default=None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(default=None, ge=-180.0, le=180.0),
    radius_km: float = Query(default=10.0, ge=1.0, le=25.0),
    specialty: Optional[str] = Query(default=None, max_length=120),
    limit: int = Query(default=15, ge=1, le=30),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if (lat is None) != (lon is None):
        raise HTTPException(
            status_code=422,
            detail="Both lat and lon must be provided together.",
        )

    if lat is None and (not location or not location.strip()):
        raise HTTPException(
            status_code=422,
            detail="Provide either a location query or lat/lon coordinates.",
        )

    specialty_focus = specialty.strip() if specialty and specialty.strip() else None
    if specialty_focus is None:
        latest = (
            db.query(Prediction)
            .filter(Prediction.user_id == current_user.id)
            .order_by(Prediction.id.desc())
            .first()
        )
        if latest and latest.recommended_specialty:
            specialty_focus = latest.recommended_specialty

    try:
        return find_nearby_hospitals(
            lat=lat,
            lon=lon,
            location=location,
            radius_km=radius_km,
            specialty_focus=specialty_focus,
            limit=limit,
        )
    except LocationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except HospitalLookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc


@router.get("/hospitals/geocode", response_model=HospitalSearchCenter)
def geocode_user_location(
    location: str = Query(..., min_length=2, max_length=200),
    current_user: User = Depends(get_current_user),
):
    try:
        lat, lon, display_name = geocode_location(location)
        return HospitalSearchCenter(lat=lat, lon=lon, display_name=display_name)
    except LocationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except HospitalLookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc


@router.get("/hospitals/route", response_model=HospitalRouteResponse)
def get_route_to_hospital(
    from_lat: float = Query(..., ge=-90.0, le=90.0),
    from_lon: float = Query(..., ge=-180.0, le=180.0),
    to_lat: float = Query(..., ge=-90.0, le=90.0),
    to_lon: float = Query(..., ge=-180.0, le=180.0),
    current_user: User = Depends(get_current_user),
):
    return get_hospital_route(
        from_lat=from_lat,
        from_lon=from_lon,
        to_lat=to_lat,
        to_lon=to_lon,
    )
