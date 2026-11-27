from alembic import context
from sqlalchemy import pool
from app import models  # noqa: F401  (register tables)
from app.core.db import Base, make_engine
from app.core.config import get_settings

target_metadata = Base.metadata


def run():
    url = context.get_x_argument(as_dictionary=True).get("url") or get_settings().database_url
    engine = make_engine(url)
    with engine.connect() as conn:
        context.configure(connection=conn, target_metadata=target_metadata, render_as_batch=url.startswith("sqlite"), compare_type=True)
        with context.begin_transaction():
            context.run_migrations()


run()
