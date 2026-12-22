"""Generate the release configuration from an owner-registered Shorebird app ID."""
import os
import re
from pathlib import Path
app_id=os.environ.get('SHOREBIRD_APP_ID','')
if not re.fullmatch(r'[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}',app_id):
    raise SystemExit('Register KB Smart Print with Shorebird and set SHOREBIRD_APP_ID.')
Path('shorebird.yaml').write_text(f'app_id: {app_id}\nauto_update: false\n')
pub=Path('pubspec.yaml')
s=pub.read_text()
if '    - shorebird.yaml' not in s:
    if '  uses-material-design: true' not in s: raise SystemExit('Flutter pubspec changed.')
    s=s.replace('  uses-material-design: true','  uses-material-design: true\n  assets:\n    - shorebird.yaml')
    pub.write_text(s)
