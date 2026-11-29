"""The English bootstrap must never fetch or install the upstream edition."""
from pathlib import Path
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]
RELEASES = "https://github.com/Mikaru0Mystic/PatchHub-English/releases"


class EnglishBootstrapTests(unittest.TestCase):
    def test_bootstrap_only_prints_manual_installation_instructions(self):
        result = subprocess.run(["bash", str(ROOT / "install.sh")],
                                capture_output=True, text=True, timeout=5)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("manual ZIP installation", result.stderr)
        self.assertIn(RELEASES, result.stderr)
        self.assertIn("No files were downloaded or installed.", result.stderr)
        source = (ROOT / "install.sh").read_text()
        self.assertNotIn("curl ", source)
        self.assertNotIn("python3 ", source)
        self.assertNotIn("raw.githubusercontent.com", source)

    def test_readmes_direct_users_to_english_zip(self):
        for name in ("README.md", "apps/decky/README.md"):
            with self.subTest(name=name):
                text = (ROOT / name).read_text()
                self.assertIn(RELEASES, text)
                self.assertIn("patchhub-decky.zip", text)
                self.assertNotIn("curl -fsSL", text)


if __name__ == "__main__":
    unittest.main()
