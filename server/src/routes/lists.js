import express from 'express';
import { ListItem, ITEM_CATEGORIES } from '../models/ListItem.js';
import { requireAuth } from '../middleware/auth.js';
import { getAccessibleList } from '../services/access.js';
import { addClient, broadcastListChange } from '../services/sseHub.js';

const router = express.Router();

router.use(requireAuth);

function serializeItem(item) {
  return {
    id: item._id,
    name: item.name,
    quantity: item.quantity,
    category: item.category,
    isPurchased: item.isPurchased,
    updatedAt: item.updatedAt,
    createdAt: item.createdAt
  };
}

async function loadListResponse(listId, userId) {
  const list = await getAccessibleList(listId, userId);

  if (!list) {
    return null;
  }

  const items = await ListItem.find({ list: list._id }).sort({ isPurchased: 1, category: 1, createdAt: 1 });

  return {
    list: {
      id: list._id,
      title: list.title,
      groupId: list.group,
      createdAt: list.createdAt
    },
    categories: ITEM_CATEGORIES,
    items: items.map(serializeItem)
  };
}

router.get('/:listId', async (req, res) => {
  const response = await loadListResponse(req.params.listId, req.user._id);

  if (!response) {
    return res.status(404).json({ message: 'List not found' });
  }

  res.json(response);
});

router.get('/:listId/events', async (req, res) => {
  const list = await getAccessibleList(req.params.listId, req.user._id);

  if (!list) {
    return res.status(404).json({ message: 'List not found' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const removeClient = addClient(list._id, res);
  const keepAlive = setInterval(() => {
    res.write(': keep-alive\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    removeClient();
  });
});

router.post('/:listId/items', async (req, res) => {
  const list = await getAccessibleList(req.params.listId, req.user._id);

  if (!list) {
    return res.status(404).json({ message: 'List not found' });
  }

  const { name, quantity = '1', category = 'Other' } = req.body;

  if (!name) {
    return res.status(400).json({ message: 'Item name is required' });
  }

  const item = await ListItem.create({
    list: list._id,
    name,
    quantity,
    category: ITEM_CATEGORIES.includes(category) ? category : 'Other',
    updatedBy: req.user._id
  });

  broadcastListChange(list._id, { action: 'item-created', itemId: item._id });
  res.status(201).json({ item: serializeItem(item) });
});

router.put('/:listId/items/:itemId', async (req, res) => {
  const list = await getAccessibleList(req.params.listId, req.user._id);

  if (!list) {
    return res.status(404).json({ message: 'List not found' });
  }

  const updates = {};
  const allowedFields = ['name', 'quantity', 'category', 'isPurchased'];

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      updates[field] = req.body[field];
    }
  }

  if (updates.category && !ITEM_CATEGORIES.includes(updates.category)) {
    updates.category = 'Other';
  }

  updates.updatedBy = req.user._id;

  const item = await ListItem.findOneAndUpdate(
    { _id: req.params.itemId, list: list._id },
    updates,
    { new: true, runValidators: true }
  );

  if (!item) {
    return res.status(404).json({ message: 'Item not found' });
  }

  broadcastListChange(list._id, { action: 'item-updated', itemId: item._id });
  res.json({ item: serializeItem(item) });
});

router.delete('/:listId/items/:itemId', async (req, res) => {
  const list = await getAccessibleList(req.params.listId, req.user._id);

  if (!list) {
    return res.status(404).json({ message: 'List not found' });
  }

  const item = await ListItem.findOneAndDelete({ _id: req.params.itemId, list: list._id });

  if (!item) {
    return res.status(404).json({ message: 'Item not found' });
  }

  broadcastListChange(list._id, { action: 'item-deleted', itemId: req.params.itemId });
  res.status(204).send();
});

export default router;
