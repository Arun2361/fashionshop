const express = require('express');
const cors = require('cors');
const connectDB = require('./database.js');
const FashionShop = require('./BackendSchema.js');

// Connect to MongoDB
connectDB();

const app = express();

// Enable CORS
app.use(cors());

// Middleware to parse JSON
app.use(express.json());


// ROOT ROUTE

app.get('/', (req, res) => {
    res.json({ 
        message: 'Fashion Shop REST API Server is running!',
        endpoints: {
            getAllProducts: 'GET /api/products',
            getProductById: 'GET /api/products/:id',
            addProduct: 'POST /api/products (1.5)',
            updateByName: 'POST /api/products/update (1.6)',
            deleteByName: 'POST /api/products/delete (1.7)',
            seasonStats: 'GET /api/products/stats/season/:season (1.8)',
            filterBySeason: 'GET /api/products/filter?season=Summer&unitsSold=100 (1.9)',
            ratingBySeason: 'GET /api/products/rating?season=Summer&minRating=4 (1.10)'
        }
    });
});


// GET ROUTES - IMPORTANT: SPECIFIC ROUTES MUST COME BEFORE :id ROUTE


// 1. GET all products
app.get('/api/products', async (req, res) => {
    try {
        const products = await FashionShop.find();
        res.json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 2. REQUIREMENT 1.9 - Filter Products (MUST BE BEFORE :id)
app.get('/api/products/filter', async (req, res) => {
    try {
        const { season, unitsSold } = req.query;
        
        if (!season || !unitsSold) {
            return res.status(400).json({ 
                message: 'Both season and unitsSold parameters are required',
                example: '/api/products/filter?season=Summer&unitsSold=100'
            });
        }
        
        const products = await FashionShop.find({
            "Season": season,
            "Units Sold": { $gt: parseInt(unitsSold) }
        })
        .limit(10)
        .sort({ "Units Sold": -1 });
        
        res.json({
            season: season,
            minUnitsSold: parseInt(unitsSold),
            count: products.length,
            products: products
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 3. REQUIREMENT 1.10 - Rating Filter (MUST BE BEFORE :id)
app.get('/api/products/rating', async (req, res) => {
    try {
        const { season, minRating } = req.query;
        
        if (!season || !minRating) {
            return res.status(400).json({ 
                message: 'Both season and minRating parameters are required',
                example: '/api/products/rating?season=Summer&minRating=4'
            });
        }
        
        const avgStats = await FashionShop.aggregate([
            {
                $match: { "Season": season }
            },
            {
                $group: {
                    _id: '$Season',
                    averageRating: { $avg: '$Customer Rating' }
                }
            }
        ]);
        
        if (avgStats.length === 0) {
            return res.status(404).json({ 
                message: `No products found for season: ${season}` 
            });
        }
        
        const averageRating = avgStats[0].averageRating;
        const ratingThreshold = parseFloat(minRating);
        
        if (averageRating >= ratingThreshold) {
            const products = await FashionShop.find({ "Season": season });
            
            res.json({
                season: season,
                averageCustomerRating: averageRating.toFixed(2),
                requiredMinRating: ratingThreshold,
                conditionMet: true,
                totalProducts: products.length,
                products: products
            });
        } else {
            res.json({
                season: season,
                averageCustomerRating: averageRating.toFixed(2),
                requiredMinRating: ratingThreshold,
                conditionMet: false,
                message: `Average rating (${averageRating.toFixed(2)}) is below the threshold (${ratingThreshold})`
            });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 4. REQUIREMENT 1.8 - Season Stats (MUST BE BEFORE :id)
app.get('/api/products/stats/season/:season', async (req, res) => {
    try {
        const season = req.params.season;
        
        const stats = await FashionShop.aggregate([
            {
                $match: { "Season": season }
            },
            {
                $group: {
                    _id: '$Season',
                    totalUnitsSold: { $sum: '$Units Sold' },
                    totalReturns: { $sum: '$Returns' },
                    totalRevenue: { $sum: '$Revenue' },
                    productCount: { $sum: 1 }
                }
            }
        ]);
        
        if (stats.length === 0) {
            return res.status(404).json({ 
                message: `No products found for season: ${season}` 
            });
        }
        
        res.json({
            season: season,
            statistics: stats[0]
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 5. GET product by ID (MUST BE LAST - AFTER ALL SPECIFIC ROUTES)
app.get('/api/products/:id', async (req, res) => {
    try {
        const product = await FashionShop.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        res.json(product);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// POST ROUTES (ORDER DOESN'T MATTER FOR THESE)


// REQUIREMENT 1.5 (3 marks) - POST method to add data
app.post('/api/products', async (req, res) => {
    try {
        const product = new FashionShop(req.body);
        const savedProduct = await product.save();
        res.status(201).json({
            message: 'Product added successfully',
            product: savedProduct
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// REQUIREMENT 1.6 (3 marks) - POST method for updating by Product Name
app.post('/api/products/update', async (req, res) => {
    try {
        const productName = req.body["Product Name"];
        
        if (!productName) {
            return res.status(400).json({ 
                message: 'Product Name is required for update' 
            });
        }
        
        const updateData = { ...req.body };
        delete updateData["Product Name"];
        
        const product = await FashionShop.findOneAndUpdate(
            { "Product Name": productName },
            updateData,
            { new: true, runValidators: true }
        );
        
        if (!product) {
            return res.status(404).json({ 
                message: `Product with name "${productName}" not found` 
            });
        }
        
        res.json({
            message: 'Product updated successfully',
            product: product
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// REQUIREMENT 1.7 (3 marks) - POST endpoint for deleting by Product Name
app.post('/api/products/delete', async (req, res) => {
    try {
        const productName = req.body["Product Name"];
        
        if (!productName) {
            return res.status(400).json({ 
                message: 'Product Name is required for deletion' 
            });
        }
        
        const product = await FashionShop.findOneAndDelete({ 
            "Product Name": productName 
        });
        
        if (!product) {
            return res.status(404).json({ 
                message: `Product with name "${productName}" not found` 
            });
        }
        
        res.json({
            message: 'Product deleted successfully',
            deletedProduct: product
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// PUT update product by ID (bonus method)
app.put('/api/products/:id', async (req, res) => {
    try {
        const product = await FashionShop.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        res.json(product);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// DELETE product by ID (bonus method)
app.delete('/api/products/:id', async (req, res) => {
    try {
        const product = await FashionShop.findByIdAndDelete(req.params.id);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        res.json({ message: 'Product deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// START SERVER

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`✅ Server is running on port ${PORT}`);
    console.log(`📍 Visit http://localhost:${PORT} to test the API`);
    console.log(`\n📋 Route Order (GET routes):`);
    console.log(`   1. /api/products (all products)`);
    console.log(`   2. /api/products/filter (specific - BEFORE :id)`);
    console.log(`   3. /api/products/rating (specific - BEFORE :id)`);
    console.log(`   4. /api/products/stats/season/:season (specific - BEFORE :id)`);
    console.log(`   5. /api/products/:id (dynamic - LAST)\n`);
});