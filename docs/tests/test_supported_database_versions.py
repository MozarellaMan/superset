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

"""Guard against the "supported database versions" docs going stale.

The documented list of supported PostgreSQL versions has drifted away from the
version the project actually ships and exercises through its ``docker compose``
stack (see GitHub issue #1). These tests pin the documentation to that source
of truth so the two cannot silently diverge again.
"""

import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]

# The published "Configuring Superset" admin doc that the issue links to.
CONFIGURING_DOC = (
    REPO_ROOT / "docs" / "admin_docs" / "configuration" / "configuring-superset.mdx"
)

# docker compose stacks that pin the metadata database image.
DOCKER_COMPOSE_FILES = [
    REPO_ROOT / "docker-compose.yml",
    REPO_ROOT / "docker-compose-non-dev.yml",
    REPO_ROOT / "docker-compose-light.yml",
    REPO_ROOT / "docker-compose-image-tag.yml",
]


def _documented_postgres_major_versions() -> set[int]:
    """Parse the PostgreSQL row of the supported-versions table."""
    text = CONFIGURING_DOC.read_text(encoding="utf-8")
    for line in text.splitlines():
        if "PostgreSQL" in line and "postgresql.org" in line and ".X" in line:
            versions = re.findall(r"(\d+)\.X", line)
            return {int(v) for v in versions}
    raise AssertionError(
        f"Could not find the PostgreSQL supported-versions row in {CONFIGURING_DOC}"
    )


def _docker_compose_postgres_major_versions() -> set[int]:
    """Collect the postgres image major versions used by docker compose."""
    majors: set[int] = set()
    for path in DOCKER_COMPOSE_FILES:
        if not path.exists():
            continue
        for match in re.finditer(r"image:\s*postgres:(\d+)", path.read_text()):
            majors.add(int(match.group(1)))
    assert majors, "No `image: postgres:<version>` pins found in docker compose files"
    return majors


def test_docker_compose_postgres_version_is_documented() -> None:
    documented = _documented_postgres_major_versions()
    shipped = _docker_compose_postgres_major_versions()
    missing = shipped - documented
    doc = CONFIGURING_DOC.relative_to(REPO_ROOT)
    assert not missing, (
        f"docker compose ships PostgreSQL {sorted(missing)} but the "
        f"supported-versions table in {doc} does not list it: {sorted(documented)}"
    )
