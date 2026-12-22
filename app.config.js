// Reads app.json and adjusts it per build.
// APK size: app.json builds only arm64-v8a (every phone from roughly 2017 on).
// The "preview-old-phones" EAS profile sets APK_ARCHS to add 32-bit phones too.
module.exports = ({ config }) => {
  const archs = process.env.APK_ARCHS?.split(',').map((a) => a.trim()).filter(Boolean);
  if (!archs?.length) return config;
  return {
    ...config,
    plugins: config.plugins.map((plugin) =>
      Array.isArray(plugin) && plugin[0] === 'expo-build-properties'
        ? [plugin[0], { ...plugin[1], android: { ...plugin[1].android, buildArchs: archs } }]
        : plugin,
    ),
  };
};
