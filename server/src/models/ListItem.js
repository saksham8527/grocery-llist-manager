import mongoose from 'mongoose';

const categories = ['Vegetables', 'Dairy', 'Snacks', 'Fruits', 'Bakery', 'Household', 'Other'];

const listItemSchema = new mongoose.Schema(
  {
    list: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShoppingList',
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: String,
      default: '1',
      trim: true
    },
    category: {
      type: String,
      enum: categories,
      default: 'Other'
    },
    isPurchased: {
      type: Boolean,
      default: false
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  { timestamps: true }
);

export const ITEM_CATEGORIES = categories;
export const ListItem = mongoose.model('ListItem', listItemSchema);
