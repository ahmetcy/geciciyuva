from dataclasses import asdict
from datetime import date

from sqlalchemy import and_, delete, exists, func, literal_column, select, update
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.engine import Connection

from ..domain.entities import (
    AccountIdentity, AccountProfile, Capacity, Carrier, Evacuation, Household, Listing, Match, Move, Notification,
    RefreshSession, Slot, UserAccount,
)
from .database import (
    account_profiles, capacities, carriers, evacuations, households, housing, matches, moves,
    notifications, recommendation_state, refresh_sessions, user_accounts, write_lock,
)


class SqlRepository:
    def __init__(self, connection: Connection):
        self.connection = connection

    def lock_writes(self) -> None:
        if self.connection.dialect.name == "postgresql":
            self.connection.execute(select(write_lock.c.id).where(write_lock.c.id == 1).with_for_update())
        else:
            self.connection.execute(update(write_lock).where(write_lock.c.id == 1).values(id=1))

    def _one(self, entity, query):
        row = self.connection.execute(query).mappings().one_or_none()
        return entity(**row) if row is not None else None

    def _many(self, entity, query):
        return [entity(**row) for row in self.connection.execute(query).mappings()]

    def _save(self, table, entity, *, seed: bool = False):
        insert = pg_insert if self.connection.dialect.name == "postgresql" else sqlite_insert
        values = asdict(entity)
        keys = [column.name for column in table.primary_key]
        statement = insert(table).values(**values)
        if seed:
            statement = statement.on_conflict_do_nothing(index_elements=keys)
        else:
            statement = statement.on_conflict_do_update(
                index_elements=keys, set_={key: value for key, value in values.items() if key not in keys},
            )
        self.connection.execute(statement)

    def get_household(self, household_id):
        return self._one(Household, select(households).where(households.c.id == household_id))

    def list_households(self):
        return self._many(Household, select(households).order_by(households.c.display_name, households.c.id))

    def save_household(self, household):
        self._save(households, household)

    def get_evacuation(self, household_id):
        return self._one(Evacuation, select(evacuations).where(evacuations.c.household_id == household_id))

    def list_evacuations(self):
        return self._many(Evacuation, select(evacuations).order_by(evacuations.c.deadline, evacuations.c.household_id))

    def save_evacuation(self, evacuation):
        self._save(evacuations, evacuation)

    def get_listing(self, listing_id):
        return self._one(Listing, select(housing).where(housing.c.id == listing_id))

    def list_listings(self, owner_id=None, near=None):
        query = select(housing)
        if owner_id is not None:
            query = query.where(housing.c.owner_id == owner_id)
        else:
            query = query.where(housing.c.status == "published")
        if near:
            latitude, longitude, radius_m = near
            if self.connection.dialect.name == "postgresql":
                location = func.ST_GeogFromText(f"SRID=4326;POINT({longitude} {latitude})")
                query = query.where(func.ST_DWithin(literal_column("housing.location"), location, radius_m))
            else:
                distance = func.great_circle_meters(housing.c.latitude, housing.c.longitude, latitude, longitude)
                query = query.where(distance <= radius_m)
        return self._many(Listing, query.order_by(housing.c.available_from, housing.c.id))

    def candidates(self, household, deadline):
        excluded = exists(select(matches.c.id).where(
            matches.c.listing_id == housing.c.id,
            (matches.c.status == "approved") | (
                (matches.c.household_id == household.id)
                & matches.c.status.in_(("household_declined", "owner_declined"))
            ),
        ))
        query = select(housing).where(
            housing.c.status == "published",
            housing.c.rent <= household.monthly_budget,
            housing.c.available_from <= deadline,
            housing.c.demo_travel_minutes <= household.max_travel_minutes,
            ~excluded,
        )
        return self._many(Listing, query)

    def save_listing(self, listing):
        self._save(housing, listing)

    def get_carrier(self, carrier_id):
        return self._one(Carrier, select(carriers).where(carriers.c.id == carrier_id))

    def list_carriers(self):
        return self._many(Carrier, select(carriers).order_by(carriers.c.name, carriers.c.id))

    def save_carrier(self, carrier):
        self._save(carriers, carrier)

    def slots(self, carrier_id=None, start: date | None = None, end: date | None = None):
        filters = []
        if carrier_id is not None:
            filters.append(capacities.c.carrier_id == carrier_id)
        if start is not None:
            filters.append(capacities.c.day >= start)
        if end is not None:
            filters.append(capacities.c.day <= end)

        assigned = func.count(moves.c.match_id).label("used")
        query = (
            select(capacities, assigned)
            .outerjoin(moves, and_(
                moves.c.carrier_id == capacities.c.carrier_id, moves.c.day == capacities.c.day,
            ))
            .where(*filters)
            .group_by(*capacities.c)
            .order_by(capacities.c.day, capacities.c.carrier_id)
        )
        results = []
        for row in self.connection.execute(query).mappings():
            values = dict(row)
            used = values.pop("used")
            results.append(Slot(Capacity(**values), used))
        return results

    def save_capacity(self, capacity):
        self._save(capacities, capacity)

    def get_match(self, match_id):
        return self._one(Match, select(matches).where(matches.c.id == match_id))

    def pair(self, household_id, listing_id):
        return self._one(Match, select(matches).where(
            matches.c.household_id == household_id, matches.c.listing_id == listing_id,
        ))

    def active_match(self, household_id):
        return self._one(Match, select(matches).where(
            matches.c.household_id == household_id, matches.c.status.in_(("pending_owner", "approved")),
        ))

    def approved_for_listing(self, listing_id):
        return self._one(Match, select(matches).where(
            matches.c.listing_id == listing_id, matches.c.status == "approved",
        ))

    def pending_for_listing(self, listing_id):
        return self._many(Match, select(matches).where(
            matches.c.listing_id == listing_id, matches.c.status == "pending_owner",
        ))

    def list_matches(self, owner_id=None):
        query = select(matches)
        if owner_id is not None:
            query = query.join(housing, housing.c.id == matches.c.listing_id).where(
                housing.c.owner_id == owner_id, matches.c.status != "household_declined",
            )
        return self._many(Match, query.order_by(matches.c.id))

    def save_match(self, match):
        self._save(matches, match)

    def get_move(self, match_id):
        return self._one(Move, select(moves).where(moves.c.match_id == match_id))

    def list_moves(self, carrier_id=None):
        query = select(moves)
        if carrier_id is not None:
            query = query.where(moves.c.carrier_id == carrier_id)
        return self._many(Move, query.order_by(moves.c.day, moves.c.match_id))

    def save_move(self, move):
        self._save(moves, move)

    def get_account(self, user_id):
        columns = user_accounts.c
        query = select(columns.id, columns.username, columns.role, columns.actor_id).where(columns.id == user_id)
        return self._one(AccountIdentity, query)

    def account_by_username(self, username):
        return self._one(UserAccount, select(user_accounts).where(user_accounts.c.username == username))

    def username_exists(self, username):
        return self.connection.execute(select(exists().where(user_accounts.c.username == username))).scalar_one()

    def create_account(self, account):
        self.connection.execute(user_accounts.insert().values(**asdict(account)))

    def get_session(self, session_id):
        return self._one(RefreshSession, select(refresh_sessions).where(refresh_sessions.c.id == session_id))

    def save_session(self, session):
        self._save(refresh_sessions, session)

    def rotate_session(self, session_id, current_digest, next_digest, now):
        result = self.connection.execute(
            update(refresh_sessions)
            .where(refresh_sessions.c.id == session_id, refresh_sessions.c.token_digest == current_digest,
                   refresh_sessions.c.expires_at > now)
            .values(token_digest=next_digest)
        )
        return result.rowcount == 1

    def delete_session(self, session_id, digest):
        self.connection.execute(delete(refresh_sessions).where(
            refresh_sessions.c.id == session_id, refresh_sessions.c.token_digest == digest,
        ))

    def delete_expired_sessions(self, user_id, now):
        self.connection.execute(delete(refresh_sessions).where(
            refresh_sessions.c.user_id == user_id, refresh_sessions.c.expires_at <= now,
        ))

    def get_profile(self, role, actor_id):
        return self._one(AccountProfile, select(account_profiles).where(
            account_profiles.c.role == role, account_profiles.c.actor_id == actor_id,
        ))

    def save_profile(self, profile):
        self._save(account_profiles, profile)

    def save_notification(self, notification):
        self.connection.execute(notifications.insert().values(**asdict(notification)))

    def list_notifications(self, role, actor_id):
        return self._many(Notification, select(notifications).where(
            notifications.c.role == role, notifications.c.actor_id == actor_id,
        ).order_by(notifications.c.created_at_ms.desc(), notifications.c.id.desc()))

    def read_notifications(self, role, actor_id, ids, read_at):
        self.connection.execute(update(notifications).where(
            notifications.c.role == role, notifications.c.actor_id == actor_id,
            notifications.c.id.in_(ids), notifications.c.read_at_ms.is_(None),
        ).values(read_at_ms=read_at))

    def delete_notification(self, role, actor_id, notification_id):
        self.connection.execute(delete(notifications).where(
            notifications.c.role == role, notifications.c.actor_id == actor_id,
            notifications.c.id == notification_id,
        ))

    def recommendation_version(self):
        return self.connection.execute(
            select(recommendation_state.c.version).where(recommendation_state.c.id == 1),
        ).scalar_one()

    def invalidate_recommendations(self):
        self.connection.execute(update(recommendation_state).where(
            recommendation_state.c.id == 1,
        ).values(version=recommendation_state.c.version + 1))

    def seed(self, entries):
        for table, entity in entries:
            self._save(table, entity, seed=True)
