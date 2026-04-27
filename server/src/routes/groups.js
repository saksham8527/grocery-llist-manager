import express from 'express';
import { Group } from '../models/Group.js';
import { GroupMember } from '../models/GroupMember.js';
import { ShoppingList } from '../models/ShoppingList.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { isGroupMember } from '../services/access.js';

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res) => {
  const memberships = await GroupMember.find({ user: req.user._id }).populate('group');
  const groups = await Promise.all(
    memberships
      .filter((membership) => membership.group)
      .map(async (membership) => {
        const lists = await ShoppingList.find({ group: membership.group._id }).sort({ createdAt: 1 });
        return {
          id: membership.group._id,
          groupName: membership.group.groupName,
          role: membership.role,
          lists: lists.map((list) => ({
            id: list._id,
            title: list.title,
            createdAt: list.createdAt
          }))
        };
      })
  );

  res.json({ groups });
});

router.post('/', async (req, res) => {
  const { groupName } = req.body;

  if (!groupName) {
    return res.status(400).json({ message: 'Group name is required' });
  }

  const group = await Group.create({ groupName, createdBy: req.user._id });
  await GroupMember.create({ group: group._id, user: req.user._id, role: 'owner' });
  const list = await ShoppingList.create({ title: 'Weekly Grocery List', group: group._id, createdBy: req.user._id });

  res.status(201).json({
    group: {
      id: group._id,
      groupName: group.groupName,
      role: 'owner',
      lists: [{ id: list._id, title: list.title, createdAt: list.createdAt }]
    }
  });
});

router.post('/:groupId/lists', async (req, res) => {
  const { groupId } = req.params;
  const { title } = req.body;

  if (!title) {
    return res.status(400).json({ message: 'List title is required' });
  }

  if (!(await isGroupMember(groupId, req.user._id))) {
    return res.status(403).json({ message: 'You do not have access to this group' });
  }

  const list = await ShoppingList.create({ title, group: groupId, createdBy: req.user._id });
  res.status(201).json({ list: { id: list._id, title: list.title, createdAt: list.createdAt } });
});

router.post('/:groupId/members', async (req, res) => {
  const { groupId } = req.params;
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Member email is required' });
  }

  const requesterMembership = await GroupMember.findOne({ group: groupId, user: req.user._id });

  if (!requesterMembership) {
    return res.status(403).json({ message: 'You do not have access to this group' });
  }

  const user = await User.findOne({ email });

  if (!user) {
    return res.status(404).json({ message: 'No registered user found with that email' });
  }

  const membership = await GroupMember.findOneAndUpdate(
    { group: groupId, user: user._id },
    { $setOnInsert: { role: 'member' } },
    { new: true, upsert: true }
  );

  res.status(201).json({
    member: {
      id: membership._id,
      userId: user._id,
      name: user.name,
      email: user.email,
      role: membership.role
    }
  });
});

export default router;
