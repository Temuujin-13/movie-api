function errorHandler(err, req, res, next) {
  if (err && err.status) {
    const payload = { message: err.message };
    if (err.field) payload.field = err.field;
    return res.status(err.status).json(payload);
  }

  // Prisma known request errors
  if (err && err.code) {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : undefined;
      const payload = { message: 'Unique constraint violation (duplicate record)' };
      if (target) payload.field = target;
      return res.status(409).json(payload);
    }

    if (err.code === 'P2003') {
      const field = err.meta?.field_name || undefined;
      const payload = { message: 'Related record not found or invalid foreign key' };
      if (field) payload.field = field;
      return res.status(400).json(payload);
    }

    if (err.code === 'P2025') {
      return res.status(404).json({ message: 'Record not found' });
    }
  }

  // Invalid JSON body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON payload' });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({ message: 'Internal server error' });
}

module.exports = errorHandler;