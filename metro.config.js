// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite on web (browser preview): load the SQLite wasm binary as an asset.
config.resolver.assetExts.push('wasm');

module.exports = config;
