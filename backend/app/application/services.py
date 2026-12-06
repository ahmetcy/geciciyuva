from dataclasses import replace
from datetime import date
from time import time_ns
from typing import Literal, TypeVar
from uuid import uuid4

from ..domain.entities import (
    AccountProfile, Capacity, Carrier, Evacuation, Household, Listing, Match, Move,
    MoveStatus, Notification, ProfileRole, Recommendation, Role,
)
from ..domain.policies import choose_slot, recommend
from .ports import RecommendationCache, Repository


class NotFound(Exception):
    pass


class Conflict(Exception):
    pass


T = TypeVar("T")


def required(value: T | None, message: str) -> T:
    if value is None:
        raise NotFound(message)
    return value


class HousingService:
    def __init__(self, repo: Repository, today: date, cache: RecommendationCache | None = None):
        self.repo = repo
        self.today = today
        self.cache = cache

    def _notify(self, role: Role, actor_id: str, title: str, message: str):
        self.repo.save_notification(Notification(
            str(uuid4()), role, actor_id, title, message, time_ns() // 1_000_000,
        ))

    def save_household(self, household: Household, *, create: bool = False) -> Household:
        self.repo.lock_writes()
        if not create:
            required(self.repo.get_household(household.id), "Hane bulunamadı.")
        active = self.repo.active_match(household.id)
        if active and active.status == "approved":
            listing = required(self.repo.get_listing(active.listing_id), "İlan bulunamadı.")
            if (
                listing.rent > household.monthly_budget
                or listing.demo_travel_minutes > household.max_travel_minutes
                or not set(household.accessibility_needs).issubset(listing.features)
            ):
                raise Conflict("Değişiklik onaylı eşleşmenin koşullarını bozuyor.")
        self.repo.save_household(household)
        self.repo.invalidate_recommendations()
        return household

    def save_evacuation(self, evacuation: Evacuation, *, create: bool = False) -> Evacuation:
        self.repo.lock_writes()
        required(self.repo.get_household(evacuation.household_id), "Hane bulunamadı.")
        if create and self.repo.get_evacuation(evacuation.household_id):
            raise Conflict("Hanenin zaten bir tahliye kaydı var.")
        active = self.repo.active_match(evacuation.household_id)
        if active and active.status == "approved":
            listing = required(self.repo.get_listing(active.listing_id), "İlan bulunamadı.")
            move = self.repo.get_move(active.id)
            earliest = move.day if move else max(self.today, listing.available_from)
            if evacuation.deadline < earliest:
                raise Conflict("Tahliye tarihi onaylı eşleşme veya taşınma planıyla çakışıyor.")
        self.repo.save_evacuation(evacuation)
        self.repo.invalidate_recommendations()
        return evacuation

    def save_listing(self, listing: Listing, *, create: bool = False) -> Listing:
        self.repo.lock_writes()
        if not create:
            current = required(self.repo.get_listing(listing.id), "İlan bulunamadı.")
            if current.owner_id != listing.owner_id:
                raise Conflict("İlanın sahibi değiştirilemez.")
            if current != listing and self.repo.approved_for_listing(listing.id):
                raise Conflict("Onaylı eşleşmesi olan ilan değiştirilemez.")
        self.repo.save_listing(listing)
        self.repo.invalidate_recommendations()
        return listing

    def recommendations(self, household_id: str) -> list[Recommendation]:
        if self.cache:
            key = f"{self.today}:{self.repo.recommendation_version()}:{household_id}"
            cached = self.cache.get(key)
            if cached is not None:
                return cached
        household = required(self.repo.get_household(household_id), "Hane bulunamadı.")
        evacuation = self.repo.get_evacuation(household_id)
        if not evacuation:
            return []
        recommendations = [
            item for listing in self.repo.candidates(household, evacuation.deadline)
            if (item := recommend(household, evacuation, listing, self.today))
        ]
        ranked = sorted(
            recommendations,
            key=lambda item: (-item.score, item.listing.rent, item.listing.id),
        )
        if self.cache:
            self.cache.set(key, ranked)
        return ranked

    def decide_household(
        self, household_id: str, listing_id: str, decision: Literal["accept", "decline"]
    ) -> Match:
        self.repo.lock_writes()
        existing = self.repo.pair(household_id, listing_id)
        status = "pending_owner" if decision == "accept" else "household_declined"
        if existing:
            if existing.status == status or (decision == "accept" and existing.status == "approved"):
                return existing
            raise Conflict("Bu öneri için daha önce karar verildi.")

        household = required(self.repo.get_household(household_id), "Hane bulunamadı.")
        listing = required(self.repo.get_listing(listing_id), "İlan bulunamadı.")
        evacuation = self.repo.get_evacuation(household_id)
        recommendation = evacuation and recommend(household, evacuation, listing, self.today)
        if not recommendation or self.repo.approved_for_listing(listing_id):
            raise Conflict("Bu ilan artık hane için uygun değil.")
        if decision == "accept" and self.repo.active_match(household_id):
            raise Conflict("Hanenin bekleyen veya onaylı bir eşleşmesi var.")
        match = Match(str(uuid4()), household_id, listing_id, recommendation.score, status)
        self.repo.save_match(match)
        self.repo.invalidate_recommendations()
        if decision == "accept":
            self._notify("owner", listing.owner_id, "Yeni konut talebi",
                         f"{household.display_name}, {listing.title} ilanınız için talep gönderdi.")
        return match

    def decide_owner(
        self, match_id: str, owner_id: str, decision: Literal["accept", "decline"]
    ) -> Match:
        self.repo.lock_writes()
        match = required(self.repo.get_match(match_id), "Eşleşme bulunamadı.")
        listing = required(self.repo.get_listing(match.listing_id), "İlan bulunamadı.")
        if listing.owner_id != owner_id:
            raise NotFound("Bu konut sahibine ait eşleşme bulunamadı.")
        status = "approved" if decision == "accept" else "owner_declined"
        if match.status == status:
            return match
        if match.status != "pending_owner":
            raise Conflict("Eşleşme konut sahibi onayı beklemiyor.")
        if decision == "accept":
            household = required(self.repo.get_household(match.household_id), "Hane bulunamadı.")
            evacuation = self.repo.get_evacuation(match.household_id)
            recommendation = evacuation and recommend(household, evacuation, listing, self.today)
            if not recommendation or self.repo.approved_for_listing(listing.id):
                raise Conflict("İlan artık uygun değil veya başka bir haneye ayrıldı.")
            match = replace(match, score=recommendation.score)
        match = replace(match, status=status)
        self.repo.save_match(match)
        self.repo.invalidate_recommendations()
        if decision == "accept":
            self._notify("household", match.household_id, "Konut talebiniz kabul edildi",
                         f"Konut sahibi {listing.title} için talebinizi onayladı.")
            self.schedule(match.id, lock=False)
            for other in self.repo.pending_for_listing(listing.id):
                self.repo.save_match(replace(other, status="owner_declined"))
                self._notify("household", other.household_id, "Konut talebiniz kapatıldı",
                             f"{listing.title} başka bir haneyle eşleşti.")
        else:
            self._notify("household", match.household_id, "Konut talebiniz reddedildi",
                         f"Konut sahibi {listing.title} için talebinizi kabul etmedi.")
        return match

    def save_capacity(self, capacity: Capacity):
        self.repo.lock_writes()
        required(self.repo.get_carrier(capacity.carrier_id), "Nakliye firması bulunamadı.")
        slots = self.repo.slots(capacity.carrier_id, capacity.day, capacity.day)
        if slots and slots[0].used > capacity.capacity:
            raise Conflict("Kapasite atanmış iş sayısının altına indirilemez.")
        self.repo.save_capacity(capacity)
        return self.repo.slots(capacity.carrier_id, capacity.day, capacity.day)[0]

    def schedule(self, match_id: str, *, lock: bool = True) -> Move | None:
        if lock:
            self.repo.lock_writes()
        match = required(self.repo.get_match(match_id), "Eşleşme bulunamadı.")
        if match.status != "approved":
            raise Conflict("Taşınma planı için konut sahibi onayı gerekli.")
        existing = self.repo.get_move(match_id)
        if existing:
            return existing
        listing = required(self.repo.get_listing(match.listing_id), "İlan bulunamadı.")
        evacuation = required(self.repo.get_evacuation(match.household_id), "Tahliye kaydı bulunamadı.")
        slot = choose_slot(self.repo.slots(
            start=max(self.today, listing.available_from), end=evacuation.deadline,
        ))
        if not slot:
            return None
        capacity = slot.capacity
        move = Move(match.id, capacity.carrier_id, capacity.day, capacity.price, "scheduled")
        self.repo.save_move(move)
        self._notify("household", match.household_id, "Taşınmanız planlandı",
                     f"{listing.title} için taşınma tarihi {move.day:%d.%m.%Y}. Firma onayı bekleniyor.")
        self._notify("carrier", move.carrier_id, "Yeni taşıma atandı",
                     f"{move.day:%d.%m.%Y} tarihli taşıma işini iş planınızdan inceleyebilirsiniz.")
        return move

    def update_move(self, match_id: str, carrier_id: str, status: MoveStatus) -> Move:
        self.repo.lock_writes()
        move = required(self.repo.get_move(match_id), "Taşınma planı bulunamadı.")
        if move.carrier_id != carrier_id:
            raise NotFound("Bu firmaya ait taşınma planı bulunamadı.")
        if move.status == status:
            return move
        if {"scheduled": "confirmed", "confirmed": "completed"}.get(move.status) != status:
            raise Conflict("Taşınma durumu bu adıma geçirilemez.")
        move = replace(move, status=status)
        self.repo.save_move(move)
        match = required(self.repo.get_match(move.match_id), "Eşleşme bulunamadı.")
        if status == "confirmed":
            self._notify("household", match.household_id, "Taşınmanız onaylandı",
                         f"Nakliye firması {move.day:%d.%m.%Y} tarihli taşınma işinizi kabul etti.")
        elif status == "completed":
            self._notify("household", match.household_id, "Taşınmanız tamamlandı",
                         "Nakliye firması taşıma işinizi tamamlandı olarak işaretledi.")
        return move


class ProfileService:
    def __init__(self, repository: Repository):
        self.repo = repository

    def get(self, role: ProfileRole, actor_id: str) -> AccountProfile:
        profile = self.repo.get_profile(role, actor_id)
        if role == "carrier":
            carrier = required(self.repo.get_carrier(actor_id), "Nakliye firması bulunamadı.")
            return AccountProfile(role, actor_id, carrier.name, profile.contact_phone if profile else None)
        return required(profile, "Profil bulunamadı.")

    def save(self, profile: AccountProfile) -> AccountProfile:
        self.repo.lock_writes()
        self.get(profile.role, profile.actor_id)
        if profile.role == "carrier":
            self.repo.save_carrier(Carrier(profile.actor_id, profile.display_name))
        self.repo.save_profile(profile)
        return profile
