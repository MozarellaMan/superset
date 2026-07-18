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
"""Guard against stale documentation about supported PostgreSQL versions.

The metadata-database documentation must not fall behind the PostgreSQL
version that Superset actually ships and tests against in its bundled
``docker-compose`` files (see GitHub issue about stale Postgres docs).
"""

import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]

CONFIGURING_DOCS = (
    REPO_ROOT / "docs" / "admin_docs" / "configuration" / "configuring-superset.mdx"
)


def _docker_compose_postgres_major_versions() -> set[int]:
    """Return the set of PostgreSQL major versions referenced by docker-compose."""
    pattern = re.compile(r"image:\s*postgres:(\d+)", re.IGNORECASE)
    versions: set[int] = set()
    for compose_file in sorted(REPO_ROOT.glob("docker-compose*.yml")):
        for match in pattern.finditer(compose_file.read_text(encoding="utf-8")):
            versions.add(int(match.group(1)))
    return versions


def _documented_postgres_major_versions() -> set[int]:
    """Return the PostgreSQL major versions listed as supported in the docs."""
    text = CONFIGURING_DOCS.read_text(encoding="utf-8")
    row = re.search(r"\|\s*\[PostgreSQL\][^|]*\|([^|]*)\|", text)
    assert row is not None, "Could not find the PostgreSQL row in the docs table"
    return {int(v) for v in re.findall(r"(\d+)\.X", row.group(1))}


def test_docker_compose_uses_postgres() -> None:
    """Sanity check that we actually detect a docker-compose Postgres version."""
    assert _docker_compose_postgres_major_versions(), (
        "Expected at least one docker-compose file to pin a postgres image"
    )


def test_docs_list_docker_compose_postgres_version() -> None:
    """Documented supported versions must include what docker-compose ships."""
    compose_versions = _docker_compose_postgres_major_versions()
    documented_versions = _documented_postgres_major_versions()
    missing = compose_versions - documented_versions
    assert not missing, (
        "The supported PostgreSQL versions in "
        f"{CONFIGURING_DOCS.relative_to(REPO_ROOT)} are stale: docker-compose "
        f"ships PostgreSQL {sorted(missing)} but the docs only list "
        f"{sorted(documented_versions)}."
    )
