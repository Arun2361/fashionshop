const mongoose = require('mongoose');

const FashionItemSchema = new mongoose.Schema({
  "Product Category": { type: String, required: true, trim: true },
  "Product Name": { type: String, required: true, trim: true, unique: true },
  "Units Sold": { type: Number, required: true, min: 0 },
  "Returns": { type: Number, required: true, min: 0 },
  "Revenue": { type: Number, required: true, min: 0 },
  "Customer Rating": { type: Number, required: true, min: 0, max: 5 },
  "Stock Level": { type: Number, required: true, min: 0 },
  "Season": { type: String, required: true, trim: true },
  "Trend Score": { type: Number, required: true }
}, {
  timestamps: true
});

const FashionItem = mongoose.model('product', FashionItemSchema, 'product');

module.exports = FashionItem;