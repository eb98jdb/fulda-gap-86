"""Review zip for an outside reviewer (ChatGPT, Gemini): the committed source at HEAD without the voice clips and
old test output, the built game, and REVIEW_NOTES.md stamped with the build number read from the code and the
commit, so the pack cannot be labelled with the wrong build (ChatGPT review FG-07, 21 Dec).
usage: python3 tools/review/zip_pack.py OUT.zip      (run ./build.sh first)"""
import io, os, re, subprocess, sys, tarfile, zipfile, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SKIP = ('voice/', 'overnight/')
def run(*a): return subprocess.run(a, cwd=ROOT, capture_output=True, check=True).stdout
def build_no(src): return int(re.search(r'GAME_BUILD = (\d+)', src).group(1))
def main(out):
    commit = run('git', 'rev-parse', '--short', 'HEAD').decode().strip()
    branch = run('git', 'rev-parse', '--abbrev-ref', 'HEAD').decode().strip()
    ui = run('git', 'show', 'HEAD:src/09_ui.js').decode()
    build = build_no(ui)
    built = open(f'{ROOT}/out/fulda-gap-86.html', encoding='utf-8').read()
    if f'GAME_BUILD = {build}' not in built: sys.exit(f'out/ is not built from HEAD (build {build}): run ./build.sh first')
    notes = open(f'{ROOT}/tools/review/REVIEW_NOTES.template.md', encoding='utf-8').read().format(BUILD=build, COMMIT=commit, BRANCH=branch, DATE=datetime.date.today().strftime('%-d %B %Y'))
    tar = tarfile.open(fileobj=io.BytesIO(run('git', 'archive', 'HEAD')))
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for m in tar.getmembers():
            if m.isfile() and not m.name.startswith(SKIP): z.writestr('fulda-gap-86/' + m.name, tar.extractfile(m).read())
        z.writestr('fulda-gap-86/fulda-gap-86.html', built)
        z.writestr('fulda-gap-86/REVIEW_NOTES.md', notes)
    print(f'{out}: build {build}, commit {commit}')
if __name__ == '__main__': main(sys.argv[1])
