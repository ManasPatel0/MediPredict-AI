from typing import List, Optional

from pydantic import BaseModel


class HospitalSearchCenter(BaseModel):
    lat: float
    lon: float
    display_name: str


class HospitalItem(BaseModel):
    id: str
    name: str
    facility_type: str
    lat: float
    lon: float
    distance_km: float
    address: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    emergency: Optional[str] = None
    specialty_tags: List[str] = []
    recommendation_note: str
    openstreetmap_url: str
    directions_url: str


class HospitalSearchResponse(BaseModel):
    query_center: HospitalSearchCenter
    radius_km: float
    specialty_focus: Optional[str] = None
    data_source: str
    attribution: str
    guidance_note: str
    total_found: int
    hospitals: List[HospitalItem]


class HospitalRouteResponse(BaseModel):
    coordinates: List[List[float]]
    distance_km: float
    duration_minutes: Optional[float] = None
    route_source: str
    external_directions_url: str
