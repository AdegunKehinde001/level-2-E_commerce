// Shopping Cart Functions

// Get database - lazy initialization
function getDatabase() {
  if (typeof window.database === "undefined" || !window.database) {
    window.database = firebase.database();
  }
  return window.database;
}

// Add Item to Cart
async function addToCart(productId, productName, price, image) {
  // Use Firebase auth state directly, not just currentUser variable
  const user = firebase.auth().currentUser;
  if (!user) {
    showAlert("Please sign in to add items to cart", "error");
    window.location.href = "auth.html";
    return;
  }

  try {
    const database = getDatabase();
    const snapshot = await database
      .ref("users/" + user.uid + "/cart")
      .once("value");
    let cart = snapshot.val() || [];

    // Check if product already in cart
    const existingItem = cart.find((item) => item.productId === productId);

    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      cart.push({
        productId: productId,
        productName: productName,
        price: price,
        image: image,
        quantity: 1,
        addedAt: new Date().getTime(),
      });
    }

    await database.ref("users/" + user.uid + "/cart").set(cart);

    updateCartBadge();
    showAlert(`${productName} added to cart!`, "success");
  } catch (error) {
    showAlert("Error adding to cart: " + error.message, "error");
  }
}

// Get User's Cart
async function getUserCart() {
  const user = firebase.auth().currentUser;
  if (!user) return [];

  try {
    const database = getDatabase();
    const snapshot = await database
      .ref("users/" + user.uid + "/cart")
      .once("value");
    return snapshot.val() || [];
  } catch (error) {
    console.error("Error getting cart:", error);
    return [];
  }
}

// Remove Item from Cart
async function removeFromCart(productId) {
  const user = firebase.auth().currentUser;
  if (!user) return;

  try {
    const database = getDatabase();
    const snapshot = await database
      .ref("users/" + user.uid + "/cart")
      .once("value");
    let cart = snapshot.val() || [];

    cart = cart.filter((item) => item.productId !== productId);

    await database.ref("users/" + user.uid + "/cart").set(cart);

    updateCartBadge();
    showAlert("Item removed from cart", "success");
    loadCart(); // Reload cart display
  } catch (error) {
    showAlert("Error removing item: " + error.message, "error");
  }
}

// Update Cart Item Quantity
async function updateCartQuantity(productId, newQuantity) {
  if (newQuantity < 1) {
    await removeFromCart(productId);
    return;
  }

  const user = firebase.auth().currentUser;
  if (!user) return;

  try {
    const database = getDatabase();
    const snapshot = await database
      .ref("users/" + user.uid + "/cart")
      .once("value");
    let cart = snapshot.val() || [];

    const item = cart.find((item) => item.productId === productId);
    if (item) {
      item.quantity = newQuantity;

      await database.ref("users/" + user.uid + "/cart").set(cart);

      updateCartBadge();
      loadCart(); // Reload cart display
    }
  } catch (error) {
    showAlert("Error updating quantity: " + error.message, "error");
  }
}

// Clear Cart
async function clearCart() {
  const user = firebase.auth().currentUser;
  if (!user) return;

  try {
    const database = getDatabase();
    await database.ref("users/" + user.uid + "/cart").set([]);

    updateCartBadge();
    showAlert("Cart cleared", "success");
    loadCart(); // Reload cart display
  } catch (error) {
    showAlert("Error clearing cart: " + error.message, "error");
  }
}

// Checkout - Create Order
async function checkout() {
  const user = firebase.auth().currentUser;
  if (!user) {
    showAlert("Please sign in to checkout", "error");
    return;
  }

  try {
    const userData = await getCurrentUserData();
    const cart = userData.cart || [];

    if (cart.length === 0) {
      showAlert("Your cart is empty", "error");
      return;
    }

    // Create order document
    const order = {
      userId: user.uid,
      userEmail: user.email,
      items: cart,
      totalAmount: cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      ),
      status: "pending",
      createdAt: new Date().getTime(),
      shippingAddress: document.getElementById("shipping-address")?.value || "",
      phoneNumber: document.getElementById("phone-number")?.value || "",
    };

    // Save order to Realtime Database
    const database = getDatabase();
    const newOrderRef = database.ref("orders").push();
    await newOrderRef.set(order);

    // Clear user's cart
    await database.ref("users/" + user.uid + "/cart").set([]);

    updateCartBadge();
    showAlert(
      "Order placed successfully! Order ID: " + newOrderRef.key,
      "success",
    );

    // Redirect to order confirmation
    setTimeout(() => {
      window.location.href = "customer-dashboard.html";
    }, 2000);
  } catch (error) {
    showAlert("Error placing order: " + error.message, "error");
  }
}

// Display Cart Items
async function loadCart() {
  const cart = await getUserCart();
  const cartContainer = document.getElementById("cart-items");
  const summaryContainer = document.getElementById("cart-summary");

  if (!cartContainer) return;

  if (cart.length === 0) {
    cartContainer.innerHTML =
      '<div class="empty-message"><h2>Your cart is empty</h2><p>Continue shopping to add items</p></div>';
    if (summaryContainer) {
      summaryContainer.innerHTML =
        "<h3>Cart Summary</h3><p>No items in cart</p>";
    }
    return;
  }

  let total = 0;
  cartContainer.innerHTML = cart
    .map((item) => {
      const itemTotal = item.price * item.quantity;
      total += itemTotal;

      return `
            <div class="cart-item" id="cart-item-${item.productId}">
                <img src="${item.image}" alt="${item.productName}" class="cart-item-image">
                <div class="cart-item-info">
                    <h3>${escapeHtml(item.productName)}</h3>
                    <p>$${item.price.toFixed(2)}</p>
                </div>
                <div class="quantity-control">
                    <button onclick="updateCartQuantity('${item.productId}', ${item.quantity - 1})">-</button>
                    <span>${item.quantity}</span>
                    <button onclick="updateCartQuantity('${item.productId}', ${item.quantity + 1})">+</button>
                </div>
                <div>
                    <div>$${itemTotal.toFixed(2)}</div>
                    <button class="btn btn-danger btn-small" onclick="removeFromCart('${item.productId}')">Remove</button>
                </div>
            </div>
        `;
    })
    .join("");

  // Update summary
  if (summaryContainer) {
    const tax = total * 0.1; // 10% tax
    const shipping = 10; // Fixed shipping
    const finalTotal = total + tax + shipping;

    summaryContainer.innerHTML = `
            <h3>Order Summary</h3>
            <div class="summary-row">
                <span>Subtotal</span>
                <span>$${total.toFixed(2)}</span>
            </div>
            <div class="summary-row">
                <span>Tax (10%)</span>
                <span>$${tax.toFixed(2)}</span>
            </div>
            <div class="summary-row">
                <span>Shipping</span>
                <span>$${shipping.toFixed(2)}</span>
            </div>
            <div class="summary-row total">
                <span>Total</span>
                <span>$${finalTotal.toFixed(2)}</span>
            </div>
            <input type="text" id="shipping-address" placeholder="Enter shipping address" class="form-group" style="width: 100%; padding: 10px; margin: 15px 0; border: 1px solid var(--border-color); border-radius: 8px;">
            <input type="text" id="phone-number" placeholder="Enter phone number" class="form-group" style="width: 100%; padding: 10px; margin: 15px 0; border: 1px solid var(--border-color); border-radius: 8px;">
            <button class="btn btn-success" style="width: 100%; margin-top: 15px;" onclick="checkout()">Proceed to Checkout</button>
            <button class="btn btn-secondary" style="width: 100%; margin-top: 10px;" onclick="continueShopping()">Continue Shopping</button>
        `;
  }
}

// Continue Shopping
function continueShopping() {
  window.location.href = "customer-shop.html";
}

// Update Cart Badge in Navigation
async function updateCartBadge() {
  const badge = document.getElementById("cart-count");
  if (!badge) return;

  const user = firebase.auth().currentUser;
  if (!user) return;

  const cart = await getUserCart();
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (count > 0) {
    badge.textContent = count;
    badge.style.display = "flex";
  } else {
    badge.style.display = "none";
  }
}
