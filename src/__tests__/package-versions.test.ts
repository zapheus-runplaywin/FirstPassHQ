// The overrides in package.json move packages that other packages bring in
// off versions that are deprecated or have advisories. These tests fail if a
// package update or a fresh lockfile brings an old copy back.

type Lock = { packages: Record<string, { version?: string }> };

const lock = require('../../package-lock.json') as Lock;

function versionsOf(name: string): string[] {
  return Object.entries(lock.packages)
    .filter(([path]) => path === `node_modules/${name}` || path.endsWith(`/node_modules/${name}`))
    .map(([, entry]) => entry.version ?? '');
}

function atLeast(version: string, minimum: string): boolean {
  const a = version.split('.').map(Number);
  const b = minimum.split('.').map(Number);
  for (let i = 0; i < b.length; i++) {
    if ((a[i] ?? 0) !== b[i]) return (a[i] ?? 0) > b[i];
  }
  return true;
}

describe('package versions in package-lock.json', () => {
  it('has no glob older than 13 (glob 7 and 10 are deprecated and unsupported)', () => {
    const versions = versionsOf('glob');
    expect(versions.length).toBeGreaterThan(0);
    expect(versions.filter((v) => !atLeast(v, '13.0.0'))).toEqual([]);
  });

  it('has no whatwg-encoding, which jsdom replaced with @exodus/bytes', () => {
    expect(versionsOf('whatwg-encoding')).toEqual([]);
    expect(versionsOf('@exodus/bytes').length).toBeGreaterThan(0);
  });

  it('has no inflight, which glob 7 needed and leaks memory', () => {
    expect(versionsOf('inflight')).toEqual([]);
  });

  it('has qs 6.17.1 or newer (GHSA-4mjr-xmp4-gh2g and three other DoS advisories)', () => {
    const versions = versionsOf('qs');
    expect(versions.length).toBeGreaterThan(0);
    expect(versions.filter((v) => !atLeast(v, '6.17.1'))).toEqual([]);
  });

  it('has test-exclude 8 or newer, which uses glob 13', () => {
    expect(versionsOf('test-exclude').filter((v) => !atLeast(v, '8.0.0'))).toEqual([]);
  });

  it('has cross-spawn 7.1.0 or newer (GHSA-ghv9-86vm-4v8m, command injection on Windows)', () => {
    const versions = versionsOf('cross-spawn');
    expect(versions.length).toBeGreaterThan(0);
    expect(versions.filter((v) => !atLeast(v, '7.1.0'))).toEqual([]);
  });

  it('has ws 7.5.16 or newer in the 7.x line (GHSA-37g9-w4hg-h9qr, GHSA-25qv-j4h4-x525)', () => {
    const versions = versionsOf('ws');
    expect(versions.some((v) => v.startsWith('7.'))).toBe(true);
    expect(versions.filter((v) => v.startsWith('7.') && !atLeast(v, '7.5.16'))).toEqual([]);
  });

  it('still lets the iOS build tools read and write plists through the newer plist', () => {
    // Expo's iOS config plugins reach plist through xcode and simple-plist,
    // which require() it; plist 5 is an ES module. Jest can't load that, so
    // the check runs in plain Node, as an EAS build's prebuild does.
    const script = [
      "const sp = require('simple-plist');",
      "const value = { UIRequiresFullScreen: false, CFBundleName: 'FirstPass HQ' };",
      'process.stdout.write(JSON.stringify(sp.parse(sp.stringify(value))));',
    ].join('\n');
    const { execFileSync } = jest.requireActual('child_process') as {
      execFileSync: (file: string, args: string[], options: { encoding: 'utf8' }) => string;
    };
    // Jest runs from the repository root, where simple-plist is installed.
    const out = execFileSync(process.execPath, ['-e', script], { encoding: 'utf8' });
    expect(JSON.parse(out)).toEqual({ UIRequiresFullScreen: false, CFBundleName: 'FirstPass HQ' });
  });

  it('keeps the atLeast check honest', () => {
    expect(atLeast('13.0.6', '13.0.0')).toBe(true);
    expect(atLeast('10.5.0', '13.0.0')).toBe(false);
    expect(atLeast('6.17.1', '6.17.1')).toBe(true);
    expect(atLeast('6.16.9', '6.17.1')).toBe(false);
    expect(atLeast('7.0.0', '6.17.1')).toBe(true);
  });
});
