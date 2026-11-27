from io import BytesIO
from urllib.request import urlopen
from zipfile import ZipFile
import os
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse
import re
import precalculate
import shutil
import time
import sys


ATLAS_EXPORTS = {
    '3.29.0-atlas': 'dcb2a006b68740f3ecbd317775c262fc6ed7b8af',
    '3.30.0-atlas': '24bd611b33fb727c0d1264185599fdd973d02d2d',
}


def fetch_atlas(version):
    revision = ATLAS_EXPORTS[version]
    root = Path('dist/data/skill-trees')
    root.mkdir(parents=True, exist_ok=True)
    target = root / version
    url = f'https://github.com/grindinggear/atlastree-export/archive/{revision}.zip'
    with TemporaryDirectory(dir=root) as temp:
        staged = Path(temp) / 'prepared'
        staged.mkdir()
        assets = staged / 'assets'
        assets.mkdir()
        prefix = f'atlastree-export-{revision}/'
        with urlopen(url) as response, ZipFile(BytesIO(response.read())) as archive:
            data = json.loads(archive.read(prefix + 'data.json'))
            (staged / 'SkillTree.json').write_text(json.dumps(data), encoding='ascii')
            for levels in data['sprites'].values():
                for sheet in levels.values():
                    name = Path(urlparse(sheet['filename']).path).name
                    if not re.fullmatch(r'[a-z0-9-]+\.(?:webp|png|jpg)', name):
                        raise ValueError(f'Unexpected sprite name: {name}')
                    if not (assets / name).exists():
                        (assets / name).write_bytes(archive.read(prefix + 'assets/' + name))
        precalculate.main(str(staged))
        tree = staged / 'SkillTree.json'
        # Match the checked-in CRLF tree on every build platform.
        tree.write_bytes(tree.read_bytes().replace(b'\r\n', b'\n').replace(b'\n', b'\r\n'))

        previous = root / (version + '.previous')
        if previous.exists():
            raise ValueError(f'Review the previous export at {previous} before refreshing')
        if target.exists():
            if (set(p.name for p in target.iterdir()) != {'SkillTree.json', 'assets'} or
                    any(not p.is_file() or not (assets / p.name).is_file() for p in (target / 'assets').iterdir())):
                raise ValueError(f'Review unexpected files in {target} before replacing the export')
            target.rename(previous)
        try:
            staged.rename(target)
        except OSError:
            if previous.exists():
                previous.rename(target)
            raise
        if previous.exists():
            shutil.rmtree(previous)
    print(f'Prepared {version} from {revision}')


def main(tree_type):
    if tree_type == 'skilltree' or tree_type == 'both':
        fetch_skill_tree()
        print("Skilltree done")
    if tree_type == 'both':
        print("Waiting for rate limit purposes")
        time.sleep(3)
    if tree_type == 'atlas' or tree_type == 'both':
        fetch_atlas('3.30.0-atlas')
        print("Atlas done")


def fetch_skill_tree():
    from github import Github
    folder_path = './dist/data/skill-trees/'
    github_repo = "skilltree-export"
    with Github() as g:
        branch = g.get_repo("grindinggear/" + github_repo).get_branch("master")
        message = branch.commit.commit.message

        match = re.search('^\\d\\.\\d+\\.\\d', message)
        version_number = base_version = (match and match.group(0) or 'unknown')
        print('Found version', version_number)
    if version_number == 'unknown':
        print('No version number found')
        sys.exit()

    zipurl = 'https://github.com/grindinggear/' + github_repo + '/archive/refs/tags/' + base_version + '.zip'
    if os.path.isdir(folder_path + version_number):
        shutil.rmtree(folder_path + version_number)
        print("Removed old files")

    with urlopen(zipurl) as zipresp:
        with ZipFile(BytesIO(zipresp.read())) as zfile:
            zfile.extractall(folder_path)

    os.rename(folder_path + github_repo + '-' + base_version, folder_path + version_number)
    os.rename(folder_path + version_number + '/data.json', folder_path + version_number + '/SkillTree.json', )

    try:
        os.remove(folder_path + version_number + "/README.md")
    except OSError as e:
        pass

    try:
        os.remove(folder_path + version_number + "/ruthless.json")
    except OSError as e:
        pass

    try:
        os.remove(folder_path + version_number + "/ruthless-league.json")
    except OSError as e:
        pass

    print("Downloaded and created folders for version " + version_number)

    precalculate.main(folder_path + version_number)

    print("Generated distances")

    with open('./models/versions/versions.ts', 'r') as f:
        data = f.readlines()
    new_version_line = ('    public static v'
                        + version_number.replace('.', '_').replace('-', '_')
                        + ' = new SemVer("'
                        + version_number + '");\n')
    if new_version_line in data:
        print("Version line already exists")
    else:
        data.insert(-1, new_version_line)
        with open('./models/versions/versions.ts', 'w') as f:
            contents = "".join(data)
            f.write(contents)

    print("Checking for league json at " + folder_path + version_number + '/league.json')
    if os.path.exists(folder_path + version_number + '/league.json'):
        print("Found league json")
        league_version_number = version_number + '-league'

        if os.path.isdir(folder_path + league_version_number):
            shutil.rmtree(folder_path + league_version_number)
            print("Removed old files")

        os.mkdir(folder_path + league_version_number)
        shutil.copytree(folder_path + version_number + '/assets/', folder_path + league_version_number + '/assets', dirs_exist_ok=True)
        os.rename(folder_path + version_number + '/league.json', folder_path + league_version_number + '/SkillTree.json', )

        print("Copied files for version " + league_version_number)

        precalculate.main(folder_path + league_version_number)

        print("Generated distances")

        with open('./models/versions/versions.ts', 'r') as f:
            data_league = f.readlines()
        new_version_line_league = ('    public static v'
                            + league_version_number.replace('.', '_').replace('-', '_')
                            + ' = new SemVer("'
                            + league_version_number + '");\n')

        if new_version_line_league in data:
            print("Version line already exists")
        else:
            data_league.insert(-1, new_version_line_league)
            with open('./models/versions/versions.ts', 'w') as f:
                contents = "".join(data_league)
                f.write(contents)


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else 'atlas'
    if mode in ATLAS_EXPORTS:
        fetch_atlas(mode)
    elif mode in ('atlas', 'both', 'skilltree'):
        main(mode)
    else:
        raise SystemExit('Specify atlas, a supported Atlas version, skilltree, or both')
