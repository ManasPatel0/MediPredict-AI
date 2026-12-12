import math
from typing import Any, Dict, List, Optional, Tuple

import httpx

OSM_HEADERS = {
    "User-Agent": "MediPredict-AI/1.1 (Healthcare Predictive Analytics Platform)",
    "Accept": "application/json",
}

NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search"
PHOTON_SEARCH_URL = "https://photon.komoot.io/api/"
OVERPASS_MIRRORS = (
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
)

OSM_ATTRIBUTION = "Data © OpenStreetMap contributors (Nominatim, Overpass API & Photon)"


class HospitalLookupError(Exception):
    """Raised when live hospital directory providers fail or return invalid results."""


class LocationNotFoundError(Exception):
    """Raised when the requested city or address cannot be geocoded."""


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(radius * c, 2)


def geocode_location(location_query: str) -> Tuple[float, float, str]:
    """Resolve a human-readable city/address via OpenStreetMap Nominatim."""
    try:
        resp = httpx.get(
            NOMINATIM_SEARCH_URL,
            params={
                "q": location_query.strip(),
                "format": "jsonv2",
                "limit": 1,
                "addressdetails": 1,
            },
            headers=OSM_HEADERS,
            timeout=10.0,
        )
        resp.raise_for_status()
        results = resp.json()
    except Exception as exc:
        raise HospitalLookupError(
            "Unable to reach OpenStreetMap geocoding service right now. Please try again."
        ) from exc

    if not results:
        raise LocationNotFoundError(
            f"Could not find location '{location_query}'. Try entering a city and country or use GPS location."
        )

    top = results[0]
    return float(top["lat"]), float(top["lon"]), str(top.get("display_name") or location_query)


def _format_osm_address(tags_or_addr: Dict[str, Any]) -> Optional[str]:
    parts = [
        tags_or_addr.get("addr:housenumber"),
        tags_or_addr.get("addr:street") or tags_or_addr.get("road"),
        tags_or_addr.get("addr:suburb") or tags_or_addr.get("suburb"),
        tags_or_addr.get("addr:city")
        or tags_or_addr.get("city")
        or tags_or_addr.get("town"),
        tags_or_addr.get("addr:state") or tags_or_addr.get("state"),
        tags_or_addr.get("addr:postcode") or tags_or_addr.get("postcode"),
    ]
    cleaned = [str(p).strip() for p in parts if p and str(p).strip()]
    if cleaned:
        return ", ".join(dict.fromkeys(cleaned))
    return None


def _build_recommendation_note(
    facility_type: str,
    distance_km: float,
    specialty_focus: Optional[str],
    specialty_tags: List[str],
    name: str,
    emergency: Optional[str],
) -> Tuple[int, str]:
    """Compute transparent ranking score & human-readable match note from real OSM metadata."""
    score = 0
    notes = []

    if facility_type == "Hospital":
        score += 30
    else:
        score += 10

    if emergency and emergency.lower() in ("yes", "designated"):
        score += 15
        notes.append("Emergency services tagged in OpenStreetMap")

    if specialty_focus:
        focus_l = specialty_focus.lower()
        name_l = name.lower()
        tags_l = " ".join(specialty_tags).lower()

        keyword_map = {
            "endocrinology": ("endocrin", "diabet", "metabolic"),
            "cardiology": ("cardio", "heart", "vascular"),
            "emergency": ("emergency", "trauma", "critical"),
            "general practice": ("general", "medical", "multi", "hospital"),
        }
        keywords = keyword_map.get(focus_l, (focus_l,))
        if any(kw in tags_l or kw in name_l for kw in keywords):
            score += 40
            notes.append(f"Matches {specialty_focus} search focus")
        elif facility_type == "Hospital":
            notes.append(f"Full hospital facility near you (confirm {specialty_focus} department)")
    else:
        notes.append(f"Nearby {facility_type.lower()} ({distance_km} km away)")

    # Favor closer facilities strongly
    proximity_bonus = max(0, int(50 - distance_km * 3))
    score += proximity_bonus

    return score, " • ".join(notes) if notes else f"{distance_km} km from search point"


def _query_overpass(lat: float, lon: float, radius_m: int) -> List[Dict[str, Any]]:
    query = (
        f"[out:json][timeout:10];"
        f'(nwr["amenity"~"^(hospital|clinic)$"](around:{radius_m},{lat},{lon}););'
        f"out center tags 40;"
    )
    for mirror in OVERPASS_MIRRORS:
        try:
            resp = httpx.post(
                mirror,
                data={"data": query},
                headers=OSM_HEADERS,
                timeout=10.0,
            )
            ctype = resp.headers.get("content-type", "").lower()
            if resp.status_code == 200 and "json" in ctype:
                elements = resp.json().get("elements", [])
                parsed: List[Dict[str, Any]] = []
                for el in elements:
                    tags = el.get("tags") or {}
                    name = str(tags.get("name") or "").strip()
                    if not name or name.lower() in ("hospital", "clinic"):
                        continue
                    el_lat = el.get("lat") or (el.get("center") or {}).get("lat")
                    el_lon = el.get("lon") or (el.get("center") or {}).get("lon")
                    if el_lat is None or el_lon is None:
                        continue
                    amenity = str(tags.get("amenity") or "hospital").capitalize()
                    raw_spec = str(tags.get("healthcare:speciality") or "")
                    spec_tags = [
                        s.strip().replace("_", " ").title()
                        for s in raw_spec.split(";")
                        if s.strip()
                    ]
                    parsed.append(
                        {
                            "id": f"osm-{el.get('type', 'node')}-{el.get('id')}",
                            "name": name,
                            "facility_type": "Hospital" if amenity == "Hospital" else "Clinic",
                            "lat": float(el_lat),
                            "lon": float(el_lon),
                            "address": tags.get("addr:full") or _format_osm_address(tags),
                            "phone": tags.get("phone") or tags.get("contact:phone"),
                            "website": tags.get("website") or tags.get("contact:website"),
                            "emergency": tags.get("emergency"),
                            "specialty_tags": spec_tags,
                            "osm_ref": f"https://www.openstreetmap.org/{el.get('type', 'node')}/{el.get('id')}",
                        }
                    )
                if parsed:
                    return parsed
        except Exception:
            continue
    return []


def _query_nominatim_poi(
    lat: float, lon: float, radius_km: float, amenity: str = "hospital"
) -> List[Dict[str, Any]]:
    lat_delta = radius_km / 111.0
    cos_lat = max(0.2, math.cos(math.radians(lat)))
    lon_delta = radius_km / (111.0 * cos_lat)
    viewbox = f"{lon - lon_delta},{lat + lat_delta},{lon + lon_delta},{lat - lat_delta}"

    resp = httpx.get(
        NOMINATIM_SEARCH_URL,
        params={
            "amenity": amenity,
            "format": "jsonv2",
            "viewbox": viewbox,
            "bounded": 1,
            "limit": 30,
            "extratags": 1,
            "addressdetails": 1,
        },
        headers=OSM_HEADERS,
        timeout=10.0,
    )
    resp.raise_for_status()
    rows = resp.json()
    parsed: List[Dict[str, Any]] = []
    for row in rows:
        name = str(row.get("name") or "").strip()
        if not name or name.lower() in ("hospital", "clinic"):
            continue
        extratags = row.get("extratags") or {}
        address_details = row.get("address") or {}
        raw_spec = str(extratags.get("healthcare:speciality") or "")
        spec_tags = [
            s.strip().replace("_", " ").title()
            for s in raw_spec.split(";")
            if s.strip()
        ]
        osm_type = row.get("osm_type", "node")
        osm_id = row.get("osm_id", row.get("place_id"))
        parsed.append(
            {
                "id": f"nom-{osm_type}-{osm_id}",
                "name": name,
                "facility_type": "Hospital"
                if row.get("type") == "hospital" or amenity == "hospital"
                else "Clinic",
                "lat": float(row["lat"]),
                "lon": float(row["lon"]),
                "address": _format_osm_address(address_details)
                or row.get("display_name"),
                "phone": extratags.get("phone") or extratags.get("contact:phone"),
                "website": extratags.get("website") or extratags.get("contact:website"),
                "emergency": extratags.get("emergency"),
                "specialty_tags": spec_tags,
                "osm_ref": f"https://www.openstreetmap.org/{osm_type}/{osm_id}",
            }
        )
    return parsed


def _query_photon_hospitals(lat: float, lon: float) -> List[Dict[str, Any]]:
    resp = httpx.get(
        PHOTON_SEARCH_URL,
        params={
            "q": "hospital",
            "lat": lat,
            "lon": lon,
            "limit": 20,
            "osm_tag": "amenity:hospital",
        },
        headers=OSM_HEADERS,
        timeout=10.0,
    )
    resp.raise_for_status()
    features = resp.json().get("features") or []
    parsed: List[Dict[str, Any]] = []
    for feat in features:
        props = feat.get("properties") or {}
        coords = (feat.get("geometry") or {}).get("coordinates") or []
        if len(coords) < 2:
            continue
        name = str(props.get("name") or "").strip()
        if not name or name.lower() in ("hospital", "clinic"):
            continue
        addr_parts = [
            props.get("street"),
            props.get("district"),
            props.get("city"),
            props.get("state"),
            props.get("postcode"),
        ]
        addr = ", ".join(str(p).strip() for p in addr_parts if p) or None
        osm_id = props.get("osm_id")
        osm_type = {"N": "node", "W": "way", "R": "relation"}.get(
            props.get("osm_type"), "node"
        )
        parsed.append(
            {
                "id": f"photon-{osm_type}-{osm_id}",
                "name": name,
                "facility_type": "Hospital",
                "lat": float(coords[1]),
                "lon": float(coords[0]),
                "address": addr,
                "phone": None,
                "website": None,
                "emergency": None,
                "specialty_tags": [],
                "osm_ref": f"https://www.openstreetmap.org/{osm_type}/{osm_id}"
                if osm_id
                else f"https://www.openstreetmap.org/?mlat={coords[1]}&mlon={coords[0]}#map=16/{coords[1]}/{coords[0]}",
            }
        )
    return parsed


def find_nearby_hospitals(
    lat: Optional[float] = None,
    lon: Optional[float] = None,
    location: Optional[str] = None,
    radius_km: float = 10.0,
    specialty_focus: Optional[str] = None,
    limit: int = 15,
) -> Dict[str, Any]:
    """Fetch genuine nearby hospitals and clinics from OpenStreetMap services."""
    if lat is not None and lon is not None:
        center_lat, center_lon = lat, lon
        display_name = location.strip() if location and location.strip() else f"{lat:.4f}, {lon:.4f}"
    elif location and location.strip():
        center_lat, center_lon, display_name = geocode_location(location)
    else:
        raise LocationNotFoundError(
            "Please provide either a city/address or latitude & longitude coordinates."
        )

    radius_m = int(radius_km * 1000)
    raw_items: List[Dict[str, Any]] = []
    source_used = "OpenStreetMap Overpass API"
    any_provider_succeeded = False

    # 1. Try Overpass API first for richest medical tags
    overpass_results = _query_overpass(center_lat, center_lon, radius_m)
    if overpass_results:
        raw_items.extend(overpass_results)
        any_provider_succeeded = True

    # 2. Fallback / supplement with Nominatim POI search (reliable structured OSM query)
    if len(raw_items) < 5:
        try:
            nom_hospitals = _query_nominatim_poi(
                center_lat, center_lon, radius_km, amenity="hospital"
            )
            raw_items.extend(nom_hospitals)
            any_provider_succeeded = True
            if not overpass_results:
                source_used = "OpenStreetMap Nominatim API"
        except Exception:
            pass

    # 3. Secondary fallback via Photon OpenStreetMap index if still empty
    if not raw_items:
        try:
            photon_results = _query_photon_hospitals(center_lat, center_lon)
            raw_items.extend(photon_results)
            any_provider_succeeded = True
            source_used = "OpenStreetMap Photon API"
        except Exception:
            pass

    if not any_provider_succeeded and not raw_items:
        raise HospitalLookupError(
            "Live OpenStreetMap hospital directory services are temporarily unavailable. Please try again shortly."
        )

    # Deduplicate by normalized name + proximity and compute distances
    seen_names = set()
    enriched: List[Tuple[int, float, Dict[str, Any]]] = []

    for item in raw_items:
        norm_name = " ".join(item["name"].lower().split())
        if norm_name in seen_names:
            continue

        dist = haversine_km(center_lat, center_lon, item["lat"], item["lon"])
        if dist > radius_km:
            continue

        seen_names.add(norm_name)
        score, rec_note = _build_recommendation_note(
            facility_type=item["facility_type"],
            distance_km=dist,
            specialty_focus=specialty_focus,
            specialty_tags=item.get("specialty_tags") or [],
            name=item["name"],
            emergency=item.get("emergency"),
        )

        directions_url = (
            f"https://www.openstreetmap.org/directions?from={center_lat},{center_lon}"
            f"&to={item['lat']},{item['lon']}"
        )

        enriched.append(
            (
                -score,
                dist,
                {
                    "id": item["id"],
                    "name": item["name"],
                    "facility_type": item["facility_type"],
                    "lat": item["lat"],
                    "lon": item["lon"],
                    "distance_km": dist,
                    "address": item.get("address"),
                    "phone": item.get("phone"),
                    "website": item.get("website"),
                    "emergency": item.get("emergency"),
                    "specialty_tags": item.get("specialty_tags") or [],
                    "recommendation_note": rec_note,
                    "openstreetmap_url": item["osm_ref"],
                    "directions_url": directions_url,
                },
            )
        )

    enriched.sort(key=lambda pair: (pair[0], pair[1]))
    final_hospitals = [entry[2] for entry in enriched[:limit]]

    guidance_note = (
        f"Showing genuine hospitals and clinics from {source_used} within {radius_km} km. "
        "Please call ahead to confirm specialist availability and appointment hours."
    )

    return {
        "query_center": {
            "lat": center_lat,
            "lon": center_lon,
            "display_name": display_name,
        },
        "radius_km": radius_km,
        "specialty_focus": specialty_focus,
        "data_source": source_used,
        "attribution": OSM_ATTRIBUTION,
        "guidance_note": guidance_note,
        "total_found": len(final_hospitals),
        "hospitals": final_hospitals,
    }


def _format_step_instruction(maneuver_type: str, modifier: Optional[str], street: str) -> str:
    road = f" onto {street}" if street else ""
    mod = (modifier or "").replace("_", " ").strip()

    if maneuver_type == "depart":
        return f"Start heading {mod or 'forward'}{road}".strip()
    if maneuver_type == "arrive":
        return "Arrive at the selected hospital"
    if maneuver_type == "roundabout" or maneuver_type == "rotary":
        return f"Enter roundabout and continue{road}".strip()
    if maneuver_type == "fork":
        return f"Keep {mod or 'on path'} at fork{road}".strip()
    if maneuver_type == "merge":
        return f"Merge {mod or ''}{road}".strip()
    if maneuver_type == "new name":
        return f"Continue{road}".strip()
    if mod:
        return f"Turn {mod}{road}".strip()
    return f"Continue{road}".strip()


def get_hospital_route(
    from_lat: float,
    from_lon: float,
    to_lat: float,
    to_lon: float,
) -> Dict[str, Any]:
    """Fetch street-level route geometry, turn-by-turn steps, and ETA from OpenStreetMap OSRM."""
    external_url = (
        f"https://www.openstreetmap.org/directions?from={from_lat},{from_lon}"
        f"&to={to_lat},{to_lon}"
    )

    try:
        resp = httpx.get(
            f"https://router.project-osrm.org/route/v1/driving/{from_lon},{from_lat};{to_lon},{to_lat}",
            params={"overview": "full", "geometries": "geojson", "steps": "true"},
            headers=OSM_HEADERS,
            timeout=9.0,
        )
        if resp.status_code == 200:
            data = resp.json()
            routes = data.get("routes") or []
            if routes:
                best = routes[0]
                raw_coords = (best.get("geometry") or {}).get("coordinates") or []
                lat_lon_coords = [
                    [float(pt[1]), float(pt[0])]
                    for pt in raw_coords
                    if isinstance(pt, (list, tuple)) and len(pt) >= 2
                ]
                steps_out: List[Dict[str, Any]] = []
                for leg in best.get("legs") or []:
                    for step in leg.get("steps") or []:
                        maneuver = step.get("maneuver") or {}
                        loc = maneuver.get("location") or []
                        if len(loc) < 2:
                            continue
                        m_type = str(maneuver.get("type") or "turn")
                        modifier = maneuver.get("modifier")
                        street = str(step.get("name") or "").strip()
                        steps_out.append(
                            {
                                "instruction": _format_step_instruction(
                                    m_type, modifier, street
                                ),
                                "street_name": street or None,
                                "distance_m": round(float(step.get("distance") or 0.0), 1),
                                "duration_s": round(float(step.get("duration") or 0.0), 1),
                                "lat": float(loc[1]),
                                "lon": float(loc[0]),
                                "maneuver_type": m_type,
                                "modifier": modifier,
                            }
                        )

                if len(lat_lon_coords) >= 2:
                    dist_km = round(float(best.get("distance", 0.0)) / 1000.0, 2)
                    duration_min = round(float(best.get("duration", 0.0)) / 60.0, 1)
                    return {
                        "coordinates": lat_lon_coords,
                        "distance_km": dist_km,
                        "duration_minutes": duration_min,
                        "route_source": "OpenStreetMap OSRM",
                        "steps": steps_out,
                        "external_directions_url": external_url,
                    }
    except Exception:
        pass

    straight_km = haversine_km(from_lat, from_lon, to_lat, to_lon)
    return {
        "coordinates": [[from_lat, from_lon], [to_lat, to_lon]],
        "distance_km": straight_km,
        "duration_minutes": None,
        "route_source": "Direct Map Reference Line",
        "steps": [
            {
                "instruction": "Head directly toward the selected hospital marker on the map",
                "street_name": None,
                "distance_m": round(straight_km * 1000.0, 1),
                "duration_s": 0.0,
                "lat": from_lat,
                "lon": from_lon,
                "maneuver_type": "depart",
                "modifier": None,
            },
            {
                "instruction": "Arrive at the selected hospital",
                "street_name": None,
                "distance_m": 0.0,
                "duration_s": 0.0,
                "lat": to_lat,
                "lon": to_lon,
                "maneuver_type": "arrive",
                "modifier": None,
            },
        ],
        "external_directions_url": external_url,
    }
