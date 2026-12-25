/** Coats: colours in sRGB hex. pat: 0 plain, 1 tabby, 2 tuxedo, 3 patches, 4 dark points, 5 spots, 6 dog. */
export const COATS = {
  marmalade: { base: 0xe2873a, dark: 0xa84e14, pale: 0xfff3e4, skin: 0xf09a94, eye: [0x9fc64a, 0x4d8a34], pat: 1, fur: 1, str: 1 },
  tuxedo: { base: 0x211f22, dark: 0x141316, pale: 0xf6f2ec, skin: 0x8d6a66, eye: [0xb9c93c, 0x4f8a2e], pat: 2, fur: 1, str: 0 },
  calico: { base: 0xf5efe6, dark: 0x2a2422, pale: 0xfaf6f0, third: 0xd5762c, skin: 0xe6a096, eye: [0xc9a531, 0x7a8d2c], pat: 3, fur: 1.1, str: 0 },
  siamese: { base: 0xe9dcc6, dark: 0x4a352b, pale: 0xf3eadb, skin: 0x6f5049, eye: [0x5fa9e6, 0x2a5fb0], pat: 4, fur: 0.75, str: 0 },
  smoke: { base: 0x8d8f94, dark: 0x4d5057, pale: 0xdadbdc, skin: 0xa9807c, eye: [0xd2b23a, 0x6d8f35], pat: 1, fur: 1.25, str: 0.9 },
  midnight: { base: 0x17161a, dark: 0x0d0c10, pale: 0x1d1c21, skin: 0x3a3032, eye: [0xf0bf2c, 0xb07a10], pat: 0, fur: 1, str: 0 },
  snowball: { base: 0xf4f1ec, dark: 0xd9d2c8, pale: 0xffffff, skin: 0xefb0a8, eye: [0x7ec1ea, 0x3a7fbe], pat: 0, fur: 1.55, str: 0 },
  ember: { base: 0xc9853f, dark: 0x3a2414, pale: 0xf2dcb8, skin: 0xa56a58, eye: [0x9ec14a, 0x4d8a34], pat: 5, fur: 0.7, str: 1 },
  dog: { base: 0x8a5a34, dark: 0x3b2a20, pale: 0xeadcc6, skin: 0x2a2020, eye: [0x5a3517, 0x2b170a], pat: 6, fur: 0.8, str: 0 },
};
