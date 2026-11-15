"""Deployment configuration checks without requiring Docker on developer machines."""
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class DeploymentTests(unittest.TestCase):
    def test_container_runs_unprivileged_with_local_only_port(self):
        dockerfile = (ROOT / "Dockerfile").read_text(encoding="utf-8")
        compose = (ROOT / "compose.yaml").read_text(encoding="utf-8")
        self.assertIn("USER buga", dockerfile)
        self.assertIn("HEALTHCHECK", dockerfile)
        self.assertIn('"127.0.0.1:8000:8000"', compose)
        self.assertIn("no-new-privileges:true", compose)
        self.assertIn("read_only: true", compose)

    def test_secrets_excluded_from_container_build(self):
        ignore = (ROOT / ".dockerignore").read_text(encoding="utf-8").splitlines()
        self.assertIn(".env", ignore)
        self.assertIn(".env.*", ignore)
        self.assertIn("data/", ignore)

    def test_deployment_guide_exists(self):
        guide = (ROOT / "docs" / "DEPLOYMENT.md").read_text(encoding="utf-8")
        self.assertIn("docker compose up --build -d", guide)
        self.assertIn("HTTPS", guide)


if __name__ == "__main__":
    unittest.main()
