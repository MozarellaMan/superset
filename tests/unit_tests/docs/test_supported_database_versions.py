# Licensed to the Apache Software Foundation (ASF) under one
# or more contributor license agreements.  See the NOTICE file
# distributed with this work for additional information
# regarding copyright ownership.  The ASF licenses this file
# to you under the Apache License, Version 2.0 (the
# "License"); you may not use this file except in compliance
# with the License.  You may obtain a copy of the License at
#
#   http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing,
# software distributed under the License is distributed on an
# "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
# KIND, either express or implied.  See the License for the
# specific language governing permissions and limitations
# under the License.
"""Guard against stale database-version documentation.

The list of supported PostgreSQL versions in the "Configuring Superset" docs
must stay in sync with the PostgreSQL image that the project actually ships in
its ``docker-compose`` files. See GitHub issue #1.
"""

from __future__ import annotations

import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]

CONFIGURING_DOCS = (
    REPO_ROOT / "docs" / "admin_docs" / "configuration" / ("configuring-superset.mdx")
)


def _docker_compose_postgres_majors() -> set[int]:
    """Major PostgreSQL versions used by the shipped docker-compose files."""
    majors: set[int] = set()
    for compose_file in REPO_ROOT.glob("docker-compose*.yml"):
        for match in re.finditer(r"image:\s*postgres:(\d+)", compose_file.read_text()):
            majors.add(int(match.group(1)))
    return majors


def _documented_postgres_majors() -> set[int]:
    """Major PostgreSQL versions listed in the supported-versions table."""
    for line in CONFIGURING_DOCS.read_text().splitlines():
        if "[PostgreSQL](https://www.postgresql.org/)" not in line:
            continue
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if len(cells) < 2:
            continue
        versions_cell = cells[1]
        # Only the supported-versions row lists versions like "16.X".
        majors = {int(m) for m in re.findall(r"(\d+)\.X", versions_cell)}
        if majors:
            return majors
    return set()


def test_docker_compose_postgres_version_is_documented() -> None:
    compose_majors = _docker_compose_postgres_majors()
    documented_majors = _documented_postgres_majors()

    assert compose_majors, "Expected at least one postgres image in docker-compose"
    assert documented_majors, "Expected a PostgreSQL supported-versions table entry"

    missing = compose_majors - documented_majors
    docs_path = CONFIGURING_DOCS.relative_to(REPO_ROOT)
    assert not missing, (
        "docker-compose ships PostgreSQL "
        f"{sorted(missing)} but the docs supported-versions table only lists "
        f"{sorted(documented_majors)}. Update {docs_path}."
    )


def test_documented_postgres_versions_are_not_end_of_life() -> None:
    """Docs should not advertise PostgreSQL releases that are past end-of-life.

    PostgreSQL support policy keeps a major release maintained for five years.
    Releases 12 and older are end-of-life and should not be advertised as
    supported. See https://www.postgresql.org/support/versioning/.
    """
    end_of_life = {9, 10, 11, 12}
    documented_majors = _documented_postgres_majors()

    stale = documented_majors & end_of_life
    assert not stale, (
        f"Docs list end-of-life PostgreSQL versions {sorted(stale)}. "
        f"Update {CONFIGURING_DOCS.relative_to(REPO_ROOT)}."
    )
