import json
import os
import tempfile
import unittest
from io import BytesIO
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile

import fetchGithubTrees as fetcher


class PinnedAtlasTest(unittest.TestCase):
    def test_default_refresh_uses_reviewed_commit_and_preserves_history_on_success_or_error(self):
        revision = '24bd611b33fb727c0d1264185599fdd973d02d2d'
        archive = BytesIO()
        prefix = f'atlastree-export-{revision}/'
        data = {
            'tree': 'Atlas', 'nodes': {'root': {}},
            'sprites': {'skills': {'1': {'filename': 'https://example.invalid/skills.webp'}}},
        }
        with ZipFile(archive, 'w') as z:
            z.writestr(prefix + 'data.json', json.dumps(data))
            z.writestr(prefix + 'assets/skills.webp', b'sprite')
            z.writestr(prefix + 'league.json', b'other ruleset')
        with tempfile.TemporaryDirectory() as temp:
            cwd = os.getcwd()
            try:
                os.chdir(temp)
                root = Path('dist/data/skill-trees')
                historical = root / '3.29.0-atlas' / 'SkillTree.json'
                historical.parent.mkdir(parents=True)
                historical.write_bytes(b'historical tree')
                with patch.object(fetcher, 'urlopen', return_value=BytesIO(archive.getvalue())) as get:
                    fetcher.main('atlas')
                    get.assert_called_once_with(f'https://github.com/grindinggear/atlastree-export/archive/{revision}.zip')
                current = root / '3.30.0-atlas'
                self.assertEqual(json.loads((current / 'SkillTree.json').read_bytes()), data)
                self.assertEqual((current / 'assets/skills.webp').read_bytes(), b'sprite')
                self.assertFalse((current / 'league.json').exists())
                with patch.object(fetcher, 'urlopen', side_effect=OSError('offline')), self.assertRaises(OSError):
                    fetcher.main('atlas')
                self.assertEqual(json.loads((current / 'SkillTree.json').read_bytes()), data)
                self.assertEqual(historical.read_bytes(), b'historical tree')
            finally:
                os.chdir(cwd)


if __name__ == '__main__':
    unittest.main()
