#!/usr/bin/env python3
"""Compare database/schema.sql with the DDL Hibernate generates from the entities.

MySQL is not available on this machine, so this static check catches the most
common mysql-profile failure: a table or column in the entities that is missing
from the hand-written schema (ddl-auto=validate would then refuse to start).

Usage:
    python scripts/compare_schema.py database/schema.sql backend/target/jpa-schema.sql
"""

import re
import sys

SKIP = ("constraint", "primary key", "unique key", "unique (", "key ", "index ", "foreign key", "check (")


def split_top_level(body):
    parts = []
    depth = 0
    current = []
    for char in body:
        if char == "(":
            depth += 1
        elif char == ")":
            depth -= 1
        if char == "," and depth == 0:
            parts.append("".join(current))
            current = []
        else:
            current.append(char)
    parts.append("".join(current))
    return parts


def parse(path):
    with open(path, encoding="utf-8") as handle:
        text = handle.read()
    tables = {}
    pattern = re.compile(r"create\s+table\s+(?:if\s+not\s+exists\s+)?[`\"]?(\w+)[`\"]?\s*\(", re.IGNORECASE)
    for match in pattern.finditer(text):
        name = match.group(1).lower()
        body = text[match.end():]
        depth = 1
        end = 0
        for index, char in enumerate(body):
            if char == "(":
                depth += 1
            elif char == ")":
                depth -= 1
                if depth == 0:
                    end = index
                    break
        columns = set()
        for item in split_top_level(body[:end]):
            item = " ".join(item.split())
            if not item:
                continue
            lowered = item.lower()
            if lowered.startswith(SKIP):
                continue
            column = item.split()[0].strip('`",')
            if re.fullmatch(r"\w+", column):
                columns.add(column.lower())
        tables[name] = columns
    return tables


def main():
    schema_path = sys.argv[1] if len(sys.argv) > 1 else "database/schema.sql"
    jpa_path = sys.argv[2] if len(sys.argv) > 2 else "backend/target/jpa-schema.sql"
    mysql = parse(schema_path)
    jpa = parse(jpa_path)
    problems = []

    for table in sorted(set(jpa) - set(mysql)):
        problems.append(f"table missing from schema.sql: {table}")
    for table in sorted(set(mysql) - set(jpa)):
        problems.append(f"table in schema.sql but not mapped: {table}")
    for table in sorted(set(mysql) & set(jpa)):
        missing = sorted(jpa[table] - mysql[table])
        extra = sorted(mysql[table] - jpa[table])
        if missing:
            problems.append(f"{table}: columns missing from schema.sql -> {', '.join(missing)}")
        if extra:
            problems.append(f"{table}: columns only in schema.sql -> {', '.join(extra)}")

    print(f"Compared {len(mysql)} schema tables with {len(jpa)} mapped tables.")
    if problems:
        print("\nMISMATCHES:")
        for problem in problems:
            print(" - " + problem)
        sys.exit(1)
    print("All mapped tables and columns exist in schema.sql with the same names.")


main()
