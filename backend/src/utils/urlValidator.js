const isAllowedTargetUrl = (targetUrl) => {
  try {
    const url = new URL(targetUrl);

    if (!['http:', 'https:'].includes(url.protocol)) {
      return false;
    }

    if (url.username || url.password) {
      return false;
    }

    if (process.env.NODE_ENV !== 'production') {
      return true;
    }

    if (url.protocol !== 'https:') {
      return false;
    }

    const allowedOrigins = [
      process.env.CLIENT_URL,
      ...(process.env.ALLOWED_TARGET_ORIGINS || '').split(',')
    ]
      .filter(value => value && value.trim())
      .map(value => new URL(value.trim()).origin);

    return allowedOrigins.includes(url.origin);
  } catch {
    return false;
  }
};

module.exports = { isAllowedTargetUrl };