# E-Commerce Module Submission (React + Node + MongoDB)

## Project Features Implemented

Frontend provides pages for:
- Product catalog browsing
- Product details
- Register / login
- Cart management
- Orders view
- Admin product management (add, edit, delete)

Backend provides:
- Authentication (JWT)
- Product management APIs
- Cart APIs
- Order processing APIs
- Role-based admin access

Database:
- MongoDB via Mongoose models: users, products, orders

## Captured Screenshots

1. `screenshots/01-product-catalog.png` - Catalog page (`/`)
2. `screenshots/02-login-page.png` - Login page (`/login`)
3. `screenshots/03-register-page.png` - Register page (`/register`)
4. `screenshots/04-product-details.png` - Product details (`/products/:id`)
5. `screenshots/05-cart-with-item.png` - Cart with item (`/cart`)
6. `screenshots/06-order-placed-cart.png` - Place order result (`/cart`)
7. `screenshots/07-orders-page.png` - Orders page (`/orders`)
8. `screenshots/08-admin-products-page.png` - Admin products (`/admin/products`)
9. `screenshots/09-admin-add-product.png` - Add product action
10. `screenshots/10-admin-update-product.png` - Update product action
11. `screenshots/11-admin-delete-product.png` - Delete product action

## Code Locations

### Frontend
- App routes and pages: `client/src/App.tsx`
- Auth state and token persistence: `client/src/state/AuthContext.tsx`
- API client (Axios): `client/src/api.ts`
- Styling: `client/src/style.css`

### Backend
- Server bootstrap: `server/src/server.js`
- App and route registration: `server/src/app.js`
- Auth middleware + admin guard: `server/src/middleware/auth.js`
- Auth routes: `server/src/routes/authRoutes.js`
- Product routes (add/update/delete for admin): `server/src/routes/productRoutes.js`
- Cart routes (add/remove): `server/src/routes/cartRoutes.js`
- Order routes (place + view): `server/src/routes/orderRoutes.js`
- Mongo connection: `server/src/config/db.js`
- Models:
  - `server/src/models/User.js`
  - `server/src/models/Product.js`
  - `server/src/models/Order.js`

### Seeder (Sample data)
- Seed script: `server/src/scripts/seed.js`
- Run command: `npm run seed` (inside `server`)

## Functional Requirements Traceability

1. User registration and login
   - `POST /api/auth/register`
   - `POST /api/auth/login`
   - Frontend pages in `client/src/App.tsx` (`/register`, `/login`)

2. View product catalog
   - `GET /api/products`
   - Frontend route `/`

3. View product details
   - `GET /api/products/:id`
   - Frontend route `/products/:id`

4. Add and remove items from cart
   - `POST /api/cart/add`
   - `POST /api/cart/remove`
   - Frontend route `/cart`

5. Place an order
   - `POST /api/orders`
   - Frontend route `/cart` (`Place Service Order`)

6. Add products (admin)
   - `POST /api/products`
   - Frontend route `/admin/products` (`Add Assignment Service`)

7. Update product information (admin)
   - `PUT /api/products/:id`
   - Frontend route `/admin/products` (`Edit` -> `Update service`)

8. Delete products (admin)
   - `DELETE /api/products/:id`
   - Frontend route `/admin/products` (`Delete`)

9. View orders
   - User orders: `GET /api/orders/mine`
   - Admin all orders: `GET /api/orders`
   - Frontend route `/orders`

## Run Instructions

1. Ensure Atlas DB credentials in `server/.env` are valid (`MONGO_URI`).
2. Backend:
   - Go to `server`
   - Create `.env` (already scaffolded from `.env.example`)
   - `npm install`
   - `npm run seed`
   - `npm run dev`
3. Frontend:
   - Go to `client`
   - `npm install`
   - `npm run dev`
4. Open `http://localhost:5173`.
