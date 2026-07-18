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
"""
Guards against the documented list of supported PostgreSQL versions drifting
out of sync with the PostgreSQL image the project actually ships in its
``docker-compose`` files (see GitHub issue #1).
"""

import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]

CONFIGURING_SUPERSET_DOC = (
    REPO_ROOT / "docs" / "admin_docs" / "configuration" / "configuring-superset.mdx"
)

POSTGRES_IMAGE_RE = re.compile(r"image:\s*postgres:(\d+)", re.IGNORECASE)


def _postgres_major_versions_in_compose() -> set[int]:
    """Return the set of PostgreSQL major versions used across compose files."""
    versions: set[int] = set()
    for compose_file in sorted(REPO_ROOT.glob("docker-compose*.yml")):
        for match in POSTGRES_IMAGE_RE.finditer(compose_file.read_text()):
            versions.add(int(match.group(1)))
    return versions


def _documented_postgres_major_versions() -> set[int]:
    """Return the PostgreSQL major versions listed in the docs support table."""
    text = CONFIGURING_SUPERSET_DOC.read_text()
    row = re.search(r"\|\s*\[PostgreSQL\][^\n]*\|([^\n]*)\|", text)
    assert row is not None, "Could not find the PostgreSQL row in the support table"
    return {int(v) for v in re.findall(r"(\d+)\.X", row.group(1))}


def test_compose_postgres_version_is_documented() -> None:
    compose_versions = _postgres_major_versions_in_compose()
    assert compose_versions, "Expected at least one postgres image in compose files"

    documented = _documented_postgres_major_versions()
    missing = compose_versions - documented
    assert not missing, (
        "docker-compose ships PostgreSQL "
        f"{sorted(compose_versions)} but the supported-versions table in "
        f"{CONFIGURING_SUPERSET_DOC.relative_to(REPO_ROOT)} only lists "
        f"{sorted(documented)}; missing {sorted(missing)}"
    )
