"""Create metadata from the exact signed APK, not a mutable latest-release pointer."""
import hashlib,json,os,re
from pathlib import Path
p=Path('KB-Smart-Print.apk')
m=re.search(r'^version:\s*([^+\s]+)\+(\d+)\s*$',Path('pubspec.yaml').read_text(),re.M)
if not m: raise SystemExit('Missing Flutter native version.')
sha=hashlib.sha256()
with p.open('rb') as f:
    for b in iter(lambda:f.read(1024*1024),b''):sha.update(b)
version,code=m.group(1),int(m.group(2))
tag='android-native-'+os.environ['GITHUB_SHA'][:12]
Path('android-update-metadata.json').write_text(json.dumps({
    'versionName':version,'buildNumber':code,'minNativeBuild':code,
    'apkUrl':'https://kb-smart-print.pages.dev/downloads/KB-Smart-Print.apk',
    'sha256':sha.hexdigest(),'releaseNotes':os.environ.get('RELEASE_NOTES','New native version of KB Smart Print.'),
    'assetUrl':f'https://github.com/kbenterprises019-lang/kb-smart-print-app/releases/download/{tag}/KB-Smart-Print.apk',
},indent=2)+'\n')
