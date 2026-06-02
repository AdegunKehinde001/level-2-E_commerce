// Product Management Functions
const storage = firebase.storage();

// Get database - lazy initialization
function getDatabase() {
  if (typeof window.database === "undefined" || !window.database) {
    window.database = firebase.database();
  }
  return window.database;
}

// Add/Update Product (Client Dashboard)
async function saveProduct(productData) {
  console.log("saveProduct called with:", productData);
  console.log("currentUser:", currentUser);

  if (!currentUser) {
    showAlert("Please sign in first", "error");
    return;
  }

  try {
    const database = getDatabase();
    const productWithMeta = {
      ...productData,
      clientId: currentUser.uid,
      createdAt: new Date().getTime(),
      updatedAt: new Date().getTime(),
    };

    console.log("Saving to Firebase:", productWithMeta);

    if (productData.id) {
      // Update existing product
      await database.ref("products/" + productData.id).update(productWithMeta);
      showAlert("Product updated successfully!", "success");
    } else {
      // Add new product
      const newRef = database.ref("products").push();
      await newRef.set(productWithMeta);
      console.log("Product saved with ID:", newRef.key);
      showAlert("Product added successfully!", "success");
      return newRef.key;
    }
  } catch (error) {
    console.error("Error saving product:", error);
    showAlert("Error saving product: " + error.message, "error");
    throw error;
  }
}

// Convert image file to Base64 string for Realtime Database
async function uploadProductImage(file) {
  if (!currentUser) {
    showAlert("Please sign in first", "error");
    return null;
  }

  try {
    // Check file size (max 1MB for base64 in database)
    if (file.size > 1048576) {
      showAlert("Image size must be less than 1MB", "error");
      return null;
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        const base64String = e.target.result; // Data URL with base64
        resolve(base64String);
      };

      reader.onerror = (error) => {
        showAlert("Error reading image: " + error.message, "error");
        reject(error);
      };

      reader.readAsDataURL(file);
    });
  } catch (error) {
    showAlert("Error uploading image: " + error.message, "error");
    throw error;
  }
}

// Get Client's Products
async function getClientProducts() {
  if (!currentUser) return [];

  try {
    const database = getDatabase();
    const snapshot = await database
      .ref("products")
      .orderByChild("clientId")
      .equalTo(currentUser.uid)
      .once("value");

    const products = [];
    snapshot.forEach((childSnapshot) => {
      products.push({
        id: childSnapshot.key,
        ...childSnapshot.val(),
      });
    });

    return products.reverse(); // Most recent first
  } catch (error) {
    console.error("Error getting client products:", error);
    return [];
  }
}

// Get All Products (Customer Shop)
async function getAllProducts(filters = {}) {
  try {
    const database = getDatabase();
    const snapshot = await database.ref("products").once("value");

    let products = [];
    snapshot.forEach((childSnapshot) => {
      const product = childSnapshot.val();
      products.push({
        id: childSnapshot.key,
        ...product,
      });
    });

    console.log("All products from Firebase:", products);

    // Filter out products with no stock for customer display
    let filteredProducts = products.filter((p) => p.stock > 0);
    console.log("Products with stock > 0:", filteredProducts);

    // Apply filters if provided
    if (filters.category) {
      filteredProducts = filteredProducts.filter(
        (p) => p.category === filters.category,
      );
      console.log("After category filter:", filteredProducts);
    }

    if (filters.maxPrice) {
      filteredProducts = filteredProducts.filter(
        (p) => p.price <= filters.maxPrice,
      );
      console.log("After price filter:", filteredProducts);
    }

    return filteredProducts.reverse(); // Most recent first
  } catch (error) {
    console.error("Error getting products:", error);
    return [];
  }
}

// Get Single Product by ID
async function getProductById(productId) {
  try {
    const database = getDatabase();
    const snapshot = await database.ref("products/" + productId).once("value");
    if (snapshot.exists()) {
      return {
        id: snapshot.key,
        ...snapshot.val(),
      };
    }
    return null;
  } catch (error) {
    console.error("Error getting product:", error);
    return null;
  }
}

// Delete Product (Client Dashboard)
async function deleteProduct(productId) {
  if (!currentUser) {
    showAlert("Please sign in first", "error");
    return false;
  }

  try {
    const database = getDatabase();
    const snapshot = await database.ref("products/" + productId).once("value");
    const product = snapshot.val();

    // Verify ownership
    if (product.clientId !== currentUser.uid) {
      showAlert("You can only delete your own products", "error");
      return false;
    }

    const db = getDatabase();
    await db.ref("products/" + productId).remove();

    // Delete associated image if exists
    if (product.image) {
      try {
        const imageRef = storage.refFromURL(product.image);
        await imageRef.delete();
      } catch (e) {
        console.warn("Image deletion failed:", e);
      }
    }

    showAlert("Product deleted successfully!", "success");
    return true;
  } catch (error) {
    showAlert("Error deleting product: " + error.message, "error");
    return false;
  }
}

// Update Product Stock
async function updateProductStock(productId, newStock) {
  try {
    const database = getDatabase();
    await database.ref("products/" + productId).update({
      stock: newStock,
      updatedAt: new Date().getTime(),
    });
    return true;
  } catch (error) {
    console.error("Error updating stock:", error);
    return false;
  }
}

// Display Products on UI
function displayProducts(products, containerId = "products-container") {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (products.length === 0) {
    container.innerHTML =
      '<div class="empty-message"><h2>No products found</h2></div>';
    return;
  }

  container.innerHTML = products
    .map(
      (product) => `
        <div class="product-card">
            <img src="${product.image || "https://via.placeholder.com/280x250?text=No+Image"}" 
                 alt="${product.name}" class="product-image">
            <div class="product-info">
                <h3 class="product-name">${escapeHtml(product.name)}</h3>
                <p class="product-description">${escapeHtml(product.description.substring(0, 80))}...</p>
                <div class="product-price">$${product.price.toFixed(2)}</div>
                <p class="product-stock">Stock: ${product.stock}</p>
                <div class="product-actions">
                    ${
                      sessionStorage.getItem("userRole") === "customer"
                        ? `<button class="btn btn-secondary btn-small" onclick="addToCart('${product.id}', '${escapeHtml(product.name)}', ${product.price}, '${product.image}')">Add to Cart</button>
                           <button class="btn btn-primary btn-small" onclick="viewProductDetail('${product.id}')">View Details</button>`
                        : `<button class="btn btn-primary btn-small" onclick="editProduct('${product.id}')">Edit</button>
                           <button class="btn btn-danger btn-small" onclick="confirmDelete('${product.id}')">Delete</button>`
                    }
                </div>
            </div>
        </div>
    `,
    )
    .join("");
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// CLIENT DASHBOARD FUNCTIONS

// Load Add Product Section
function loadAddProduct() {
  document.getElementById("add-product-section").style.display = "block";
  document.getElementById("my-products-section").style.display = "none";
  document.getElementById("stats-section").style.display = "none";
  document
    .querySelectorAll(".sidebar-item")
    .forEach((item) => item.classList.remove("active"));
  document.querySelectorAll(".sidebar-item")[0].classList.add("active");
}

// Load My Products Section
async function loadMyProducts() {
  document.getElementById("add-product-section").style.display = "none";
  document.getElementById("my-products-section").style.display = "block";
  document.getElementById("stats-section").style.display = "none";
  document
    .querySelectorAll(".sidebar-item")
    .forEach((item) => item.classList.remove("active"));
  document.querySelectorAll(".sidebar-item")[1].classList.add("active");

  const products = await getClientProducts();
  displayProducts(products, "my-products-section");
}

// Load Statistics Section
async function loadStats() {
  document.getElementById("add-product-section").style.display = "none";
  document.getElementById("my-products-section").style.display = "none";
  document.getElementById("stats-section").style.display = "block";
  document
    .querySelectorAll(".sidebar-item")
    .forEach((item) => item.classList.remove("active"));
  document.querySelectorAll(".sidebar-item")[2].classList.add("active");

  const products = await getClientProducts();
  const totalProducts = products.length;
  const totalStock = products.reduce((sum, product) => sum + product.stock, 0);

  document.getElementById("total-products").textContent = totalProducts;
  document.getElementById("total-stock").textContent = totalStock;
}

// Edit Product
async function editProduct(productId) {
  const product = await getProductById(productId);
  if (!product) {
    showAlert("Product not found", "error");
    return;
  }

  // Pre-fill the form with existing data
  document.getElementById("product-name").value = product.name;
  document.getElementById("product-category").value = product.category;
  document.getElementById("product-description").value = product.description;
  document.getElementById("product-price").value = product.price;
  document.getElementById("product-stock").value = product.stock;

  // Store product ID for update
  document.getElementById("product-form").dataset.productId = productId;
  document.getElementById("product-form").dataset.existingImage = product.image;
  document.querySelector(".btn").textContent = "Update Product";

  loadAddProduct();
}

// Confirm Delete Product
function confirmDelete(productId) {
  if (confirm("Are you sure you want to delete this product?")) {
    deleteProduct(productId).then(() => {
      loadMyProducts();
    });
  }
}

// CUSTOMER SHOP FUNCTIONS

// View Product Details
async function viewProductDetail(productId) {
  const product = await getProductById(productId);
  if (!product) {
    showAlert("Product not found", "error");
    return;
  }

  const detailHTML = `
    <div style="background: white; padding: 30px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
      <button onclick="loadShop()" style="margin-bottom: 20px; padding: 10px 20px; background: var(--primary-color); color: white; border: none; border-radius: 8px; cursor: pointer;">← Back to Shop</button>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 30px;">
        <div>
          <img src="${product.image}" alt="${product.name}" style="width: 100%; border-radius: 8px; object-fit: cover;">
        </div>
        <div>
          <h1>${escapeHtml(product.name)}</h1>
          <p style="color: var(--secondary-color); font-size: 18px; margin: 10px 0;">Category: ${escapeHtml(product.category)}</p>
          <h2 style="color: var(--primary-color); font-size: 32px; margin: 20px 0;">$${product.price.toFixed(2)}</h2>
          <p style="font-size: 18px; color: ${product.stock > 0 ? "green" : "red"};">
            ${product.stock > 0 ? `Stock: ${product.stock}` : "Out of Stock"}
          </p>
          <h3>Description:</h3>
          <p>${escapeHtml(product.description)}</p>
          ${
            product.stock > 0
              ? `
            <button class="btn btn-secondary" style="width: 100%; padding: 15px; font-size: 18px; margin-top: 30px;" onclick="addToCart('${product.id}', '${escapeHtml(product.name)}', ${product.price}, '${product.image}')">Add to Cart</button>
          `
              : '<button class="btn btn-disabled" style="width: 100%; padding: 15px; opacity: 0.5; cursor: not-allowed;">Out of Stock</button>'
          }
        </div>
      </div>
    </div>
  `;

  document.getElementById("products-container").innerHTML = detailHTML;
}
