import { GroupMember } from '../models/GroupMember.js';
import { ShoppingList } from '../models/ShoppingList.js';

export async function isGroupMember(groupId, userId) {
  return Boolean(await GroupMember.exists({ group: groupId, user: userId }));
}

export async function getAccessibleList(listId, userId) {
  const list = await ShoppingList.findById(listId);

  if (!list) {
    return null;
  }

  const allowed = await isGroupMember(list.group, userId);
  return allowed ? list : null;
}
