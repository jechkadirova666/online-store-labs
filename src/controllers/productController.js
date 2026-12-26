const products = require('../data/products');

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function parsePrice(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function nextId() {
  return products.reduce((max, product) => Math.max(max, product.id), 0) + 1;
}

class ProductController {
  getAll(req, res) {
    let result = products;

    if (typeof req.query.manufacturer === 'string' && req.query.manufacturer.trim()) {
      const manufacturer = req.query.manufacturer.trim().toLowerCase();
      result = result.filter((p) => p.manufacturer.toLowerCase() === manufacturer);
    }

    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const search = req.query.search.trim().toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search) ||
          p.manufacturer.toLowerCase().includes(search)
      );
    }

    return res.json(result);
  }

  getById(req, res) {
    const id = parseId(req.params.id);
    const product = id === null ? undefined : products.find((p) => p.id === id);

    if (!product) {
      return res.status(404).json({ message: 'Товар не найден' });
    }

    return res.json(product);
  }

  create(req, res) {
    const { name, description, manufacturer } = req.body || {};
    const price = parsePrice(req.body?.price);

    if (
      !isNonEmptyString(name) ||
      !isNonEmptyString(description) ||
      !isNonEmptyString(manufacturer) ||
      price === null ||
      price < 0
    ) {
      return res.status(400).json({
        message: 'Укажите name, description, manufacturer и неотрицательный price'
      });
    }

    const product = {
      id: nextId(),
      name: name.trim(),
      description: description.trim(),
      manufacturer: manufacturer.trim(),
      price
    };

    products.push(product);
    return res.status(201).json(product);
  }

  update(req, res) {
    const id = parseId(req.params.id);
    const product = id === null ? undefined : products.find((p) => p.id === id);

    if (!product) {
      return res.status(404).json({ message: 'Товар не найден' });
    }

    const body = req.body || {};
    const hasField = (key) => Object.prototype.hasOwnProperty.call(body, key);
    const updates = {};

    for (const field of ['name', 'description', 'manufacturer']) {
      if (hasField(field)) {
        if (!isNonEmptyString(body[field])) {
          return res.status(400).json({ message: `Поле ${field} должно быть непустой строкой` });
        }
        updates[field] = body[field].trim();
      }
    }

    if (hasField('price')) {
      const price = parsePrice(body.price);
      if (price === null || price < 0) {
        return res.status(400).json({ message: 'Поле price должно быть неотрицательным числом' });
      }
      updates.price = price;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'Нет полей для обновления' });
    }

    Object.assign(product, updates);
    return res.json(product);
  }

  delete(req, res) {
    const id = parseId(req.params.id);
    const index = id === null ? -1 : products.findIndex((p) => p.id === id);

    if (index === -1) {
      return res.status(404).json({ message: 'Товар не найден' });
    }

    products.splice(index, 1);
    return res.status(204).end();
  }
}

module.exports = new ProductController();

