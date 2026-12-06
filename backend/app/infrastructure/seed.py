from datetime import date

from ..domain.entities import AccountProfile, Capacity, Carrier, Evacuation, Household, Listing, UserAccount
from .database import account_profiles, capacities, carriers, evacuations, households, housing, user_accounts
from .tokens import hasher

DEMO_TODAY = date(2026, 12, 6)


def seed_demo(repo, password: str | None):
    profiles = [
        Household("household-1", "Ayşe Demir", "tenant", 3, 22000, "Rasimpaşa, Kadıköy", "Kadıköy, İstanbul", None, 60, ["elevator"]),
        Household("household-2", "Mert Kaya", "owner", 2, 18500, "Hasanpaşa, Kadıköy", None, "Kadıköy, İstanbul", 50, []),
        Household("household-3", "Deniz Arı", "tenant", 4, 24000, "Bostancı, Kadıköy", "Kadıköy, İstanbul", None, 60, ["ground_floor"]),
    ]
    records = [
        Evacuation("household-1", "Kadıköy", "Rasimpaşa", date(2026, 12, 30)),
        Evacuation("household-2", "Kadıköy", "Hasanpaşa", date(2027, 1, 5)),
        Evacuation("household-3", "Kadıköy", "Bostancı", date(2027, 1, 12)),
    ]
    listings = [
        Listing("home-1", "owner-1", "Aydınlık 2+1 daire", "Kadıköy", "Kozyatağı", 18500, "2+1", date(2026, 12, 15), ["elevator", "daylight"], 34, "published", 40.9689, 29.1018),
        Listing("home-2", "owner-1", "Bakımlı 2+1 daire", "Kadıköy", "Fikirtepe", 20000, "2+1", date(2026, 12, 20), ["elevator", "balcony"], 41, "published", 40.9851, 29.0473),
        Listing("home-3", "owner-1", "Geniş 3+1 daire", "Kadıköy", "Erenköy", 22500, "3+1", date(2027, 1, 10), ["ground_floor", "balcony"], 48, "published", 40.9706, 29.0808),
        Listing("home-4", "owner-1", "Bakımlı 1+1 daire", "Kadıköy", "Acıbadem", 16000, "1+1", date(2027, 1, 1), ["furnished", "balcony"], 25, "draft", None, None),
    ]
    firms = [Carrier("carrier-1", "Mavi Nakliyat"), Carrier("carrier-2", "Ada Nakliyat")]
    availability = [
        Capacity("carrier-1", date(2026, 12, 15), 1, 6500, None),
        Capacity("carrier-1", date(2026, 12, 19), 2, 6300, None),
        Capacity("carrier-1", date(2026, 12, 22), 2, 6400, None),
        Capacity("carrier-2", date(2026, 12, 20), 1, 6900, None),
        Capacity("carrier-2", date(2027, 1, 11), 2, 7200, None),
    ]
    account_details = [
        AccountProfile("owner", "owner-1", "Konut sahibi", None),
        AccountProfile("municipality", "municipality-1", "Kadıköy Belediyesi", None),
    ]
    for table, entries in (
        (households, profiles), (evacuations, records), (housing, listings),
        (carriers, firms), (capacities, availability), (account_profiles, account_details),
    ):
        repo.seed((table, entity) for entity in entries)

    if password:
        accounts = (
            ("hane", "household", "household-1"),
            ("konut", "owner", "owner-1"),
            ("nakliye", "carrier", "carrier-1"),
            ("belediye", "municipality", "municipality-1"),
        )
        for username, role, actor_id in accounts:
            if not repo.username_exists(username):
                account = UserAccount(actor_id, username, role, actor_id, hasher.hash(password))
                repo.seed(((user_accounts, account),))
