"""Where the repo and the browser are, for every test script, so tests run from any checkout: James's machine,
a Claude workspace or GitHub Actions. Test scripts start with `from fgpaths import ROOT, CHROME`.

ROOT    the repo folder (this file's parent's parent)
CHROME  Google Chrome when installed (the game is tested in it day to day), else None: Playwright then uses its own
        Chromium. Set FG_CHROME to choose another browser binary."""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = os.environ.get('FG_CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
