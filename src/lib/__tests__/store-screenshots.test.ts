/**
 * The store screenshots (docs/store/screenshots/README.md) go straight into Play Console and
 * App Store Connect, which refuse an image at the wrong size or with transparency. Each folder
 * holds its store slot's size, and every PNG is plain RGB (colour type 2, no alpha).
 */
const { readFileSync, readdirSync } = jest.requireActual("fs") as {
  readFileSync(path: string): Uint8Array;
  readdirSync(path: string): string[];
};

const ROOT = "docs/store/screenshots";
const SLOTS: [string, number, number, number][] = [
  ["app-store/iphone-6.9", 1320, 2868, 8],
  ["app-store/ipad-13", 2064, 2752, 4],
  ["play/phone", 1080, 1920, 8],
  ["play/tablet-7", 1920, 1080, 5],
  ["play/tablet-10", 2560, 1440, 5],
];

function png(file: string) {
  const b = readFileSync(file);
  expect(String.fromCharCode(b[1], b[2], b[3])).toBe("PNG");
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return {
    width: view.getUint32(16),
    height: view.getUint32(20),
    colourType: b[25],
  };
}

describe.each(SLOTS)("%s", (dir, width, height, count) => {
  const files = readdirSync(`${ROOT}/${dir}`)
    .filter((f) => f.endsWith(".png"))
    .sort();

  it(`holds ${count} numbered screenshots, in order`, () => {
    expect(files).toHaveLength(count);
    files.forEach((f, i) =>
      expect(f.startsWith(String(i + 1).padStart(2, "0") + "-")).toBe(true),
    );
  });

  it(`has every one at ${width} × ${height}, with no transparency`, () => {
    for (const f of files)
      expect(png(`${ROOT}/${dir}/${f}`)).toEqual({
        width,
        height,
        colourType: 2,
      });
  });
});

it("has the Play feature graphic at 1024 × 500, with no transparency", () => {
  expect(png(`${ROOT}/play/feature-graphic.png`)).toEqual({
    width: 1024,
    height: 500,
    colourType: 2,
  });
});
