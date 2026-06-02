# ShopHub - Ecommerce Platform

A complete ecommerce website built with HTML, CSS, JavaScript, and Firebase.

## 🚀 Features

### For Clients (Sellers)

- User authentication (Sign In/Sign Up)
- Upload and manage products
- View product statistics
- Control product inventory
- Upload product images to Firebase Storage

### For Customers

- User authentication (Sign In/Sign Up)
- Browse all available products
- Filter products by category and price
- Add items to shopping cart
- Manage cart (increase/decrease quantity, remove items)
- Checkout and place orders
- View order confirmation

## 📋 Prerequisites

Before you start, make sure you have:

- A Firebase project created at [firebase.google.com](https://firebase.google.com)
- Firebase credentials (API Key, Project ID, etc.)
- A modern web browser (Chrome, Firefox, Safari, Edge)

## ⚙️ Setup Instructions

### 1. Create Firebase Project

1. Go to [Firebase Console](https://firebase.google.com/console)
2. Click "Create a new project"
3. Enter your project name and click "Continue"
4. Follow the setup wizard
5. Once created, go to Project Settings (gear icon)

### 2. Get Firebase Credentials

1. In Project Settings, scroll down to "Your apps"
2. Click the Web icon to add a web app
3. Copy the Firebase configuration object
4. It will look like this:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
};
```

### 3. Configure Firebase in Project

1. Open `js/firebase-config.js`
2. Replace the placeholder values with your actual Firebase credentials

### 4. Enable Firebase Services

In Firebase Console:

**Authentication:**

- Go to Authentication → Sign-in method
- Enable "Email/Password" provider

**Firestore Database:**

- Go to Firestore Database → Create database
- Choose "Start in test mode"
- Select location and create

**Cloud Storage:**

- Go to Storage → Get started
- Use default settings

### 5. Setup Firestore Security Rules

In Firestore Database → Rules, replace with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth.uid == uid;
    }
    match /products/{doc=**} {
      allow read: if true;
      allow create, update: if request.auth != null;
      allow delete: if request.auth.uid == resource.data.clientId;
    }
    match /orders/{doc=**} {
      allow read: if request.auth.uid == resource.data.userId;
      allow create: if request.auth != null;
    }
  }
}
```

### 6. Setup Cloud Storage Security Rules

In Cloud Storage → Rules, replace with:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /products/{userId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth.uid == userId;
    }
  }
}
```

## 🎯 How to Use

### Starting the Application

1. Open `index.html` in your web browser
2. Choose your role: "Client" or "Customer"
3. Click the respective button to proceed

### For Clients (Product Sellers)

1. Click "Client Dashboard"
2. Sign Up or Sign In
3. Click "Add Product" in the sidebar
4. Fill in product details:
   - Product Name
   - Category
   - Description
   - Price
   - Stock Quantity
   - Product Image
5. Click "Add Product" to upload
6. View all your products in "My Products"
7. View statistics in "Statistics"

### For Customers (Shoppers)

1. Click "Shop Now"
2. Sign Up or Sign In
3. Browse products (filter by category or price if needed)
4. Click "Add to Cart" on any product
5. Click the shopping cart icon to view your cart
6. Adjust quantities or remove items as needed
7. Enter shipping address and phone number
8. Click "Proceed to Checkout" to place order

## 📁 Project Structure

```
├── index.html                          # Landing page
├── pages/
│   ├── auth.html                       # Authentication page
│   ├── client-dashboard.html           # Client product management
│   ├── customer-shop.html              # Customer shopping interface
│   └── cart.html                       # Shopping cart page
├── css/
│   └── style.css                       # All styling
├── js/
│   ├── firebase-config.js              # Firebase configuration
│   ├── auth.js                         # Authentication functions
│   ├── products.js                     # Product management
│   └── cart.js                         # Shopping cart functions
└── README.md                           # This file
```

## 🔒 Database Structure

### Firestore Collections

**users**

```
{
  uid: "user_id",
  email: "user@example.com",
  fullName: "User Name",
  role: "client" or "customer",
  createdAt: timestamp,
  cart: [array of cart items]
}
```

**products**

```
{
  name: "Product Name",
  category: "Electronics",
  description: "Product description",
  price: 99.99,
  stock: 50,
  image: "image_url",
  clientId: "seller_uid",
  createdAt: timestamp,
  updatedAt: timestamp
}
```

**orders**

```
{
  userId: "customer_uid",
  userEmail: "customer@example.com",
  items: [array of order items],
  totalAmount: 299.97,
  status: "pending",
  createdAt: timestamp,
  shippingAddress: "123 Main St",
  phoneNumber: "123-456-7890"
}
```

## 🛠️ Troubleshooting

### Products not loading

- Check that Firestore database is enabled
- Verify security rules allow reading products
- Check browser console for errors

### Can't upload images

- Verify Cloud Storage is enabled
- Check storage security rules
- Ensure file is a valid image format

### Authentication not working

- Verify Email/Password authentication is enabled
- Check Firebase credentials in `firebase-config.js`
- Clear browser cache and try again

## 🚀 Future Enhancements

- Product reviews and ratings
- Search functionality
- Payment integration
- Order tracking
- Email notifications
- Admin dashboard with analytics
- Wishlist feature
- Product recommendations

## 📝 License

This project is open source and available for learning and development purposes.

## 💡 Tips

- Always test thoroughly before deploying to production
- Keep Firebase credentials secure (never commit them to version control)
- Regularly backup your Firestore data
- Monitor Cloud Storage usage to avoid unexpected charges
- Use Firebase's monitoring tools to track performance

## 📞 Support

For issues or questions:

1. Check the troubleshooting section
2. Review Firebase documentation
3. Check browser console for error messages
4. Verify all Firebase services are properly configured

---

**Built with ❤️ using Firebase**
