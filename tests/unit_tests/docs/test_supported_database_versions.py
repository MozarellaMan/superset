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
"""Guard against stale supported-database-version documentation.

The "Configuring Superset" admin docs advertise the PostgreSQL versions the
project supports. That table must stay in sync with the PostgreSQL image the
project actually ships and tests (its ``docker-compose*.yml`` files), and it
must not advertise majors that fall outside PostgreSQL's support window. See
GitHub issue #1.
"""

from __future__ import annotations

import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]

CONFIGURING_DOCS = (
    REPO_ROOT / "docs" / "admin_docs" / "configuration" / "configuring-superset.mdx"
)

# PostgreSQL keeps five major versions under active support at any time.
# https://www.postgresql.org/support/versioning/
POSTGRES_SUPPORTED_MAJORS = 5


def _shipped_postgres_majors() -> set[int]:
    """Major PostgreSQL versions pinned by the shipped docker-compose files."""
    majors: set[int] = set()
    for compose_file in REPO_ROOT.glob("docker-compose*.yml"):
        for match in re.finditer(r"image:\s*postgres:(\d+)", compose_file.read_text()):
            majors.add(int(match.group(1)))
    return majors


def _documented_postgres_majors() -> set[int]:
    """Major PostgreSQL versions listed in the docs supported-versions table."""
    for line in CONFIGURING_DOCS.read_text().splitlines():
        if "[PostgreSQL](https://www.postgresql.org/)" not in line:
            continue
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if len(cells) < 2:
            continue
        # The supported-versions row lists majors like "16.X"; the driver row
        # (same engine link) contains none, so an empty result skips it.
        majors = {int(m) for m in re.findall(r"(\d+)\.X", cells[1])}
        if majors:
            return majors
    return set()


def test_shipped_postgres_version_is_documented() -> None:
    shipped = _shipped_postgres_majors()
    documented = _documented_postgres_majors()

    assert shipped, "Expected at least one postgres image pin in docker-compose*.yml"
    assert documented, "Could not find the PostgreSQL supported-versions table"

    missing = shipped - documented
    assert not missing, (
        "docker-compose ships PostgreSQL "
        f"{sorted(shipped)} but the docs supported-versions table "
        f"{sorted(documented)} does not list {sorted(missing)}"
    )


def test_documented_postgres_versions_are_within_support_window() -> None:
    shipped = _shipped_postgres_majors()
    documented = _documented_postgres_majors()

    assert shipped, "Expected at least one postgres image pin in docker-compose*.yml"
    assert documented, "Could not find the PostgreSQL supported-versions table"

    # Anything older than the newest shipped major minus the support window is
    # end-of-life and should not be advertised as supported.
    floor = max(shipped) - (POSTGRES_SUPPORTED_MAJORS - 1)
    out_of_window = {major for major in documented if major < floor}
    assert not out_of_window, (
        "docs supported-versions table advertises end-of-life PostgreSQL majors "
        f"{sorted(out_of_window)} (support window starts at {floor}.X, "
        f"derived from newest shipped {max(shipped)}.X)"
    )
