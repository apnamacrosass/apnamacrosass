#!/usr/bin/env python3
"""Brings every page up to date, in the only order that works, and then checks the whole website.

  python3 tools/build.py

Run it after every change. Each step reads what the step before has written:
  1 pictures       sizes of the site's own pictures                      tools/pictures.py
  2 library        pages of the engineering library                      engineering/tools/build.mjs
  3 first words    first robot, first city, number of companies          tools/first_view.mjs
  4 skills         which skills have lessons, the wall in skills.html    tools/skills_index.mjs
    recordings     which pages can be read by a recorded voice           tools/say/recorded.mjs
    search lists   what the assistant finds                              tools/assistant_index.mjs
  5 menus          menu, footer, home tiles and the version of the files  tools/nav.py
  6 search engines owner, link previews, structured data, sitemap.xml     tools/seo.py
  7 security       the rules in the head of every page                   tools/security.py
  8 offline        the list of files that are kept for use without internet  tools/offline_files.mjs
  9 check          every link, import, picture and page                  tools/check.py
"""
import pathlib, subprocess, sys, time

ROOT = pathlib.Path(__file__).resolve().parent.parent
STEPS = ['tools/pictures.py', 'engineering/tools/build.mjs', 'tools/first_view.mjs', 'tools/skills_index.mjs', 'tools/say/recorded.mjs', 'tools/assistant_index.mjs', 'tools/nav.py', 'tools/seo.py', 'tools/security.py', 'tools/offline_files.mjs', 'tools/check.py']


def main():
    for step in STEPS:
        start = time.time()
        run = subprocess.run([sys.executable if step.endswith('.py') else 'node', str(ROOT / step)], cwd=ROOT, capture_output=True, text=True)
        last = (run.stdout.strip().splitlines() or [''])[-1 if run.returncode == 0 and step != 'tools/check.py' else 0]
        print(f'{"ok    " if run.returncode == 0 else "FAILED"} {step:30} {time.time() - start:4.1f} s  {last[:140]}', flush=True)
        if run.returncode:
            sys.exit(run.stdout + run.stderr)


if __name__ == '__main__':
    main()
