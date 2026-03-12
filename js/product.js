import { supabase } from './supabase.js';
import { CONFIG } from './config.js';

const productDetailsContainer = document.getElementById('product-details');
let currentProduct = null;
let selectedColor = null;

document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    const autoBook = urlParams.get('book');

    if (!productId) {
        productDetailsContainer.innerHTML = '<div class="empty-state">Product not found.</div>';
        return;
    }

    fetchProductDetails(productId, autoBook === 'true');
});

async function fetchProductDetails(id, autoBook) {
    try {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;
        
        currentProduct = data;
        
        // Default to first color if available
        if (data.colour_options && data.colour_options.length > 0) {
            selectedColor = data.colour_options[0];
        }

        renderProductDetails(data);

        // If 'book=true' was in URL, try to book immediately (if color selection isn't strictly required or we just use default)
        // For better UX, we just scroll to the button if they need to pick a color, or we could redirect right away.
        if (autoBook) {
            // we'll let them see the page, maybe focus the button
            const btn = document.getElementById('book-btn');
            if (btn) btn.scrollIntoView({ behavior: 'smooth' });
        }

    } catch (error) {
        console.error('Error fetching product details:', error.message);
        productDetailsContainer.innerHTML = '<div class="empty-state">Product not found or error loading details.</div>';
    }
}

function renderProductDetails(product) {
    let priceHtml = '';
    let currentPrice = product.main_price;

    if (product.discount_price && product.discount_price < product.main_price) {
        currentPrice = product.discount_price;
        priceHtml = `
            <span class="product-detail-main-price">₹${product.main_price}</span>
            <span class="product-detail-discount-price">₹${product.discount_price}</span>
        `;
    } else {
        priceHtml = `<span class="product-detail-discount-price">₹${product.main_price}</span>`;
    }

    let colorsHtml = '';
    if (product.colour_options && product.colour_options.length > 0) {
        const swatches = product.colour_options.map((color, index) => 
            `<div class="color-option ${index === 0 ? 'selected' : ''}" 
                  style="background-color: ${color};" 
                  data-color="${color}" 
                  title="${color}"></div>`
        ).join('');
        
        colorsHtml = `
            <div class="product-options">
                <h4>Select Color: <span id="selected-color-name" style="color: var(--text-muted); font-weight: normal; font-size: 0.9rem;">${product.colour_options[0]}</span></h4>
                <div class="color-selector">
                    ${swatches}
                </div>
            </div>
        `;
    }

    const stockHtml = product.stock_quantity > 0 
        ? `<div class="stock-status in-stock">✓ In Stock (${product.stock_quantity} available)</div>`
        : `<div class="stock-status out-of-stock">✗ Out of Stock</div>`;

    productDetailsContainer.innerHTML = `
        <div class="product-detail-image">
            <img src="${product.product_image_url || 'https://via.placeholder.com/600x600?text=No+Image'}" alt="${product.product_name}" onerror="this.src='https://via.placeholder.com/600x600?text=Image+Not+Found'">
        </div>
        <div class="product-detail-info">
            <div class="product-detail-category">${product.category}</div>
            <h1 class="product-detail-title">${product.product_name}</h1>
            <div class="product-detail-price">
                ${priceHtml}
            </div>
            
            <p class="product-detail-desc">${product.short_description || 'No description available.'}</p>
            
            ${colorsHtml}
            ${stockHtml}
            
            <button id="book-btn" class="btn" ${product.stock_quantity <= 0 ? 'disabled style="background-color:#555; cursor:not-allowed;"' : ''}>Book This Item</button>
        </div>
    `;

    // Add event listeners for colors
    if (product.colour_options && product.colour_options.length > 0) {
        const colorOptions = document.querySelectorAll('.color-option');
        const selectedColorName = document.getElementById('selected-color-name');

        colorOptions.forEach(option => {
            option.addEventListener('click', (e) => {
                colorOptions.forEach(opt => opt.classList.remove('selected'));
                e.target.classList.add('selected');
                selectedColor = e.target.getAttribute('data-color');
                selectedColorName.textContent = selectedColor;
            });
        });
    }

    // Add event listener for booking
    const bookBtn = document.getElementById('book-btn');
    if (bookBtn && product.stock_quantity > 0) {
        bookBtn.addEventListener('click', () => {
            const message = `Hello! I want to order this product:%0A%0A*${product.product_name}*%0AColor: ${selectedColor || 'N/A'}%0APrice: ₹${currentPrice}%0AURL: ${window.location.href}`;
            const whatsappUrl = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${message}`;
            window.open(whatsappUrl, '_blank');
        });
    }
}