import { supabase } from './supabase.js';

// Elements
const featuredContainer = document.getElementById('featured-products');
const allProductsContainer = document.getElementById('all-products');
const filterBtns = document.querySelectorAll('.filter-btn');

let allProducts = [];

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    if (featuredContainer) {
        fetchFeaturedProducts();
    }
    
    if (allProductsContainer) {
        fetchAllProducts();
        setupFilters();
    }
});

// Fetch featured products
async function fetchFeaturedProducts() {
    try {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('featured', true)
            .limit(4);

        if (error) throw error;
        
        renderProducts(data, featuredContainer);
    } catch (error) {
        console.error('Error fetching featured products:', error.message);
        if (featuredContainer) {
            featuredContainer.innerHTML = '<div class="empty-state">Failed to load featured products.</div>';
        }
    }
}

// Fetch all products
async function fetchAllProducts() {
    try {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .order('created_date', { ascending: false });

        if (error) throw error;
        
        allProducts = data;
        renderProducts(allProducts, allProductsContainer);
    } catch (error) {
        console.error('Error fetching all products:', error.message);
        if (allProductsContainer) {
            allProductsContainer.innerHTML = '<div class="empty-state">Failed to load products.</div>';
        }
    }
}

// Setup Category Filters
function setupFilters() {
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Update active state
            filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');

            const category = e.target.getAttribute('data-category');
            
            if (category === 'all') {
                renderProducts(allProducts, allProductsContainer);
            } else {
                const filtered = allProducts.filter(p => p.category.toLowerCase() === category.toLowerCase());
                renderProducts(filtered, allProductsContainer);
            }
        });
    });
}

// Render products to a specific container
function renderProducts(products, container) {
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!products || products.length === 0) {
        container.innerHTML = '<div class="empty-state">No products found.</div>';
        return;
    }

    products.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        
        // Handle prices
        let priceHtml = '';
        if (product.discount_price && product.discount_price < product.main_price) {
            priceHtml = `
                <span class="main-price">₹${product.main_price}</span>
                <span class="discount-price">₹${product.discount_price}</span>
            `;
        } else {
            priceHtml = `<span class="discount-price">₹${product.main_price}</span>`;
        }

        // Handle color swatches preview
        let colorsHtml = '';
        if (product.colour_options && product.colour_options.length > 0) {
            const swatches = product.colour_options.slice(0, 3).map(color => 
                `<div class="swatch" style="background-color: ${color};" title="${color}"></div>`
            ).join('');
            
            colorsHtml = `
                <div class="color-swatches">
                    ${swatches}
                    ${product.colour_options.length > 3 ? `<span style="font-size: 0.8rem; align-self: center;">+${product.colour_options.length - 3}</span>` : ''}
                </div>
            `;
        }

        card.innerHTML = `
            <img src="${product.product_image_url || 'https://via.placeholder.com/300x250?text=No+Image'}" alt="${product.product_name}" class="product-image" onerror="this.src='https://via.placeholder.com/300x250?text=Image+Not+Found'">
            <div class="product-info">
                <span class="product-category">${product.category}</span>
                <h3 class="product-name">${product.product_name}</h3>
                <div class="product-price-container">
                    ${priceHtml}
                </div>
                ${colorsHtml}
                <p class="product-desc">${product.short_description || ''}</p>
                
                <div class="card-actions">
                    <a href="product.html?id=${product.id}" class="btn btn-outline">View Details</a>
                    <a href="product.html?id=${product.id}&book=true" class="btn">Book Now</a>
                </div>
            </div>
        `;
        
        container.appendChild(card);
    });
}