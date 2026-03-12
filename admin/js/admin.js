import { supabase } from '../../js/supabase.js';

const productForm = document.getElementById('product-form');
const productListContainer = document.getElementById('admin-product-list');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const formMessage = document.getElementById('form-message');

let allProducts = [];
let isEditing = false;

document.addEventListener('DOMContentLoaded', () => {
    loadAdminProducts();

    productForm.addEventListener('submit', handleFormSubmit);
    cancelBtn.addEventListener('click', resetForm);
});

async function loadAdminProducts() {
    try {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .order('created_date', { ascending: false });

        if (error) throw error;
        
        allProducts = data;
        renderAdminProducts(allProducts);
    } catch (error) {
        console.error('Error fetching admin products:', error.message);
        productListContainer.innerHTML = '<tr><td colspan="7" class="empty-state">Failed to load products.</td></tr>';
    }
}

function renderAdminProducts(products) {
    productListContainer.innerHTML = '';
    
    if (!products || products.length === 0) {
        productListContainer.innerHTML = '<tr><td colspan="7" class="empty-state">No products found. Add one above!</td></tr>';
        return;
    }

    products.forEach(product => {
        const tr = document.createElement('tr');
        
        const priceDisplay = product.discount_price && product.discount_price < product.main_price 
            ? `₹${product.discount_price} <br><small style="text-decoration:line-through; color:var(--text-muted)">₹${product.main_price}</small>`
            : `₹${product.main_price}`;

        tr.innerHTML = `
            <td>
                <img src="${product.product_image_url || 'https://via.placeholder.com/50'}" alt="${product.product_name}" class="admin-table-img" onerror="this.src='https://via.placeholder.com/50'">
            </td>
            <td><strong>${product.product_name}</strong></td>
            <td style="text-transform: capitalize;">${product.category}</td>
            <td>${priceDisplay}</td>
            <td>
                <span class="${product.stock_quantity > 0 ? 'text-success' : 'text-danger'}">
                    ${product.stock_quantity}
                </span>
            </td>
            <td>${product.featured ? '⭐ Yes' : 'No'}</td>
            <td class="action-buttons">
                <button class="btn-edit" data-id="${product.id}">Edit</button>
                <button class="btn-delete" data-id="${product.id}">Delete</button>
            </td>
        `;
        
        productListContainer.appendChild(tr);
    });

    // Add event listeners to dynamically created buttons
    document.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.target.getAttribute('data-id');
            const product = allProducts.find(p => p.id == id);
            if (product) populateForm(product);
        });
    });

    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.target.getAttribute('data-id');
            if (confirm('Are you sure you want to delete this product?')) {
                deleteProduct(id);
            }
        });
    });
}

function populateForm(product) {
    document.getElementById('product-id').value = product.id;
    document.getElementById('product_name').value = product.product_name;
    document.getElementById('category').value = product.category.toLowerCase();
    document.getElementById('product_image_url').value = product.product_image_url;
    document.getElementById('main_price').value = product.main_price;
    document.getElementById('discount_price').value = product.discount_price || '';
    document.getElementById('stock_quantity').value = product.stock_quantity;
    document.getElementById('featured').checked = product.featured;
    
    if (product.colour_options && product.colour_options.length > 0) {
        document.getElementById('colour_options').value = product.colour_options.join(', ');
    } else {
        document.getElementById('colour_options').value = '';
    }
    
    document.getElementById('short_description').value = product.short_description;

    isEditing = true;
    formTitle.textContent = 'Edit Product';
    submitBtn.textContent = 'Update Product';
    cancelBtn.style.display = 'inline-block';
    
    // Scroll to form
    document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
}

function resetForm() {
    productForm.reset();
    document.getElementById('product-id').value = '';
    isEditing = false;
    formTitle.textContent = 'Add New Product';
    submitBtn.textContent = 'Add Product';
    cancelBtn.style.display = 'none';
    formMessage.innerHTML = '';
}

async function handleFormSubmit(e) {
    e.preventDefault();
    
    submitBtn.disabled = true;
    submitBtn.textContent = isEditing ? 'Updating...' : 'Adding...';
    formMessage.innerHTML = '';

    const id = document.getElementById('product-id').value;
    const coloursStr = document.getElementById('colour_options').value;
    const colour_options = coloursStr ? coloursStr.split(',').map(c => c.trim()).filter(c => c !== '') : [];

    const productData = {
        product_name: document.getElementById('product_name').value,
        category: document.getElementById('category').value,
        product_image_url: document.getElementById('product_image_url').value,
        main_price: parseFloat(document.getElementById('main_price').value),
        discount_price: document.getElementById('discount_price').value ? parseFloat(document.getElementById('discount_price').value) : null,
        stock_quantity: parseInt(document.getElementById('stock_quantity').value, 10),
        featured: document.getElementById('featured').checked,
        colour_options: colour_options,
        short_description: document.getElementById('short_description').value,
        status: 'active'
    };

    try {
        if (isEditing && id) {
            const { error } = await supabase
                .from('products')
                .update(productData)
                .eq('id', id);

            if (error) throw error;
            showMessage('Product updated successfully!', 'success');
        } else {
            const { error } = await supabase
                .from('products')
                .insert([productData]);

            if (error) throw error;
            showMessage('Product added successfully!', 'success');
        }

        resetForm();
        loadAdminProducts(); // Reload list
    } catch (error) {
        console.error('Error saving product:', error);
        showMessage(`Error: ${error.message}`, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = isEditing ? 'Update Product' : 'Add Product';
    }
}

async function deleteProduct(id) {
    try {
        const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', id);

        if (error) throw error;
        
        // Optimistic update
        allProducts = allProducts.filter(p => p.id != id);
        renderAdminProducts(allProducts);
        
        showMessage('Product deleted successfully.', 'success');
    } catch (error) {
        console.error('Error deleting product:', error);
        alert(`Failed to delete product: ${error.message}`);
    }
}

function showMessage(msg, type) {
    formMessage.innerHTML = `<div class="msg-${type}">${msg}</div>`;
    setTimeout(() => {
        formMessage.innerHTML = '';
    }, 5000);
}