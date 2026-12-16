#!/usr/bin/env python3
"""The redesign that was previewed in v2/ is the live site since 16 Dec 2026.
Everything is now built by tools/build_pages.py; this just runs it."""
import pathlib, runpy
runpy.run_path(str(pathlib.Path(__file__).resolve().parent / "build_pages.py"), run_name="__main__")
