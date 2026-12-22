// Learn more https://docs.expo.dev/guides/customizing-metro
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite on web (browser preview): load the SQLite wasm binary as an asset.
config.resolver.assetExts.push('wasm');

// The Windows desktop wrapper (desktop/) has its own node_modules and build output; keep Metro out of it.
const desktopDir = path.join(__dirname, 'desktop');
config.resolver.blockList = [new RegExp(`^${desktopDir.replace(/[\\/.*+?^${}()|[\]]/g, '\\$&')}[\\\\/].*`)];

module.exports = config;
