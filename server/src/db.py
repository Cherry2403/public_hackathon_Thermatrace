from typing import Optional

import duckdb

DB_PATH = "data/db.duckdb"


def get_db():
    con = duckdb.connect(DB_PATH, read_only=True)
    try:
        yield con
    finally:
        con.close()


def get_db_fresh() -> duckdb.DuckDBPyConnection:
    """Plain (non-generator) connection for use outside FastAPI dependency injection."""
    return duckdb.connect(DB_PATH, read_only=True)


def to_dicts(
    con: duckdb.DuckDBPyConnection, query: str, params: list = []
) -> list[dict]:
    result = con.execute(query, params)
    cols = [d[0] for d in result.description]
    return [dict(zip(cols, row)) for row in result.fetchall()]


def apply_pagination(query: str, page: Optional[int], page_size: int) -> str:
    if page is not None:
        offset = (page - 1) * page_size
        query += f" LIMIT {page_size} OFFSET {offset}"
    return query
