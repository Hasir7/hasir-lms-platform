module.exports = userRepository => (req, res, next) => {
  req.currentUser = req.session?.userId ? userRepository.find(Number(req.session.userId)) : null;
  res.locals.currentUser = req.currentUser;
  next();
};
