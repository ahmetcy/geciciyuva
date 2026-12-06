from datetime import date

from .entities import Evacuation, Household, Listing, Recommendation, Slot


def recommend(
    household: Household, evacuation: Evacuation, listing: Listing, today: date
) -> Recommendation | None:
    if (
        listing.status != "published"
        or listing.rent > household.monthly_budget
        or listing.demo_travel_minutes > household.max_travel_minutes
        or not set(household.accessibility_needs).issubset(listing.features)
        or max(listing.available_from, today) > evacuation.deadline
    ):
        return None

    rent_ratio = listing.rent / household.monthly_budget
    travel_ratio = listing.demo_travel_minutes / household.max_travel_minutes
    score = round(100 * (1 - (rent_ratio + travel_ratio) / 2))
    reasons = ["Kira bütçe sınırınız içinde", "Temsili ulaşım süresi sınırınız içinde"]
    if household.accessibility_needs:
        reasons.append("Erişilebilirlik ihtiyaçlarınızı karşılıyor")
    return Recommendation(listing, score, reasons)


def choose_slot(slots: list[Slot]) -> Slot | None:
    return min(
        (slot for slot in slots if slot.used < slot.capacity.capacity),
        key=lambda slot: (
            slot.capacity.day,
            slot.capacity.price is None,
            slot.capacity.price or 0,
            slot.capacity.carrier_id,
        ),
        default=None,
    )
