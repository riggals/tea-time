// Dynamic Expo config wrapper so GitHub Pages subpath builds set experiments.baseUrl
// via EXPO_BASE_URL (e.g., EXPO_BASE_URL=/tea-time), while local/root builds stay "/".
module.exports = ({ config }) => {
  const raw = (process.env.EXPO_BASE_URL || "").trim();
  const baseUrl = raw && raw !== "/" ? "/" + raw.replace(/^\/+|\/+$/g, "") : "";
  return {
    ...config,
    experiments: {
      ...(config.experiments || {}),
      ...(baseUrl ? { baseUrl } : {}),
    },
  };
};
