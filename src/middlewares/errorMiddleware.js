function notFound(req, res) {
  return res.status(404).json({ message: 'Маршрут не найден' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Некорректный JSON в теле запроса' });
  }

  if (
    err.status === 413 ||
    err.code === 'LIMIT_FILE_SIZE' ||
    /file size limit|too large/i.test(String(err.message || ''))
  ) {
    return res.status(413).json({ message: 'Файл слишком большой' });
  }

  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json({
      message: 'Ошибка валидации',
      errors: err.errors.map((e) => e.message)
    });
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({
      message: 'Запись с такими данными уже существует',
      errors: err.errors.map((e) => e.message)
    });
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json({ message: 'Связанная запись не существует' });
  }

  const status = Number.isInteger(err.status) ? err.status : 500;
  if (status >= 500) {
    console.error(err);
  }

  return res.status(status).json({
    message: status >= 500 ? 'Внутренняя ошибка сервера' : err.message
  });
}

module.exports = { notFound, errorHandler };
