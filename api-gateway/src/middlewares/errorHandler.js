module.exports = (err, _req, res, _next) => {
  console.error(err);
  res.status(400).json({ error: err.message || 'Bad Request' });
};
