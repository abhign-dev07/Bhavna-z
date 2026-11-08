# Bhavna'z --- Technical Requirements Document (TRD)

**Project:** Bhavna'z\
**Document Type:** Technical Requirements Document\
**Version:** 1.0\
**Status:** Initial Draft

------------------------------------------------------------------------

## 1. Technical Overview

Bhavna'z is an e-commerce platform for handmade women's clothing.

The platform must support: - Product browsing and purchasing. - Product
variants and inventory management. - Customer authentication and
accounts. - Shopping cart and checkout. - Online payments and
WhatsApp-based COD confirmation. - Custom outfit requests and
quotations. - Promotional offers. - Order tracking and notifications. -
Product reviews and ratings. - A comprehensive admin dashboard.

The system should be modular, maintainable, secure and scalable.

**Technology stack:** To be selected separately. This document does not
mandate a frontend framework, backend framework, database or hosting
provider.

## 2. System Architecture

The application should be divided into the following logical modules:

1.  Customer-facing frontend.
2.  Backend application/API.
3.  Database and data storage.
4.  Authentication and authorization.
5.  Product and inventory management.
6.  Cart and order management.
7.  Payment integration.
8.  WhatsApp integration.
9.  Customization request management.
10. Promotional offer management.
11. Admin dashboard.
12. Analytics and reporting.

Each module should have clearly separated responsibilities to make
future modifications easier.

## 3. User Roles and Permissions

### 3.1 Guest

-   Browse products, categories and collections.
-   Search for products.
-   View product details, images, videos, prices and reviews.
-   View available sizes and colours.
-   Cannot see exact stock quantities.
-   Cannot add products to cart or place orders.
-   Cannot submit customization requests.
-   Can use WhatsApp enquiry links.

### 3.2 Registered Customer

-   All guest permissions.
-   Add products to cart.
-   View exact stock quantities for variants.
-   Place orders.
-   Submit customization requests.
-   Manage profile and saved delivery address.
-   View orders and customization requests.
-   Submit and delete eligible product reviews.

### 3.3 Administrator

The administrator should have comprehensive control over the website,
including products, inventory, customers, orders, customization
requests, payments, promotions, homepage content, policies, settings and
analytics.

Admin-only information must never be exposed to customers.

## 4. Authentication Module

Support three login methods:

-   Email and password.
-   Phone number and OTP.
-   Google authentication.

Technical requirements: - Secure password storage using appropriate
password hashing. - OTP generation, expiry and verification. -
Authentication session management. - Protected customer and admin
routes. - Forgot-password functionality. - Role-based access control.

Customers must authenticate before adding products to cart, purchasing
or submitting customization requests.

## 5. Product Management Module

### 5.1 Product Data

Each product should support:

-   Unique product ID.
-   Product name.
-   Description.
-   Regular price.
-   Category.
-   Collection assignments.
-   Fabric/material information.
-   Care instructions.
-   Size chart.
-   Product images.
-   Optional additional images.
-   Optional product video.
-   Product status.

### 5.2 Product Variants

Products must support multiple sizes and colours.

Initial standard sizes:

`XS, S, M, L, XL, XXL`

Each size-colour combination must have its own inventory record.

Example:

  Size   Colour     Stock
  ------ -------- -------
  S      Red            5
  M      Red            3
  L      Red            0
  S      Blue           2
  M      Blue           4

Requirements: - Customers select a size and colour before purchasing. -
Logged-in customers can see exact stock quantities. - Guests can see
available options but not exact quantities. - Out-of-stock variants
cannot be purchased. - Admin can add, edit and remove variants.

### 5.3 Product Status

Support: - Active. - Out of Stock. - Draft.

Only eligible active products and available variants should be
purchasable.

## 6. Product Browsing and Search

The website should support:

-   Product search by product name.
-   Category-based browsing.
-   Collection-based browsing.
-   Product detail pages.
-   Related product recommendations.

Initial collections: - New Arrivals. - Trending. - Bestsellers. -
Festive Wear.

No filtering or sorting functionality is required initially. Product
display order will be controlled by the administrator.

## 7. Shopping Cart Module

The cart must support multiple different products in one order.

Each cart item should contain: - Product ID. - Variant ID. - Selected
size. - Selected colour. - Quantity. - Current applicable price.

Functional requirements: - Add products to cart. - Change quantity. -
Change size or colour. - Remove products. - Display item prices and
total. - Persist cart data across visits and logins. - Validate stock
before checkout. - Keep unavailable items in the cart with an Out of
Stock label. - Prevent checkout if any item is unavailable. - Show a
confirmation prompt before removing an item.

Guests must not have shopping cart functionality.

The backend must validate stock and prices again during checkout rather
than trusting frontend values.

## 8. Checkout and Address Management

Customers can maintain one saved delivery address in their account.

Address management: - Add an address. - Edit an existing address. -
Replace an existing address.

Checkout must use the saved address.

Customers cannot enter or modify a different delivery address directly
during checkout.

Checkout should display: - Products and selected variants. -
Quantities. - Subtotal. - Applicable discount. - Delivery charges. -
Final payable amount. - Payment method.

After successful order placement, redirect the customer to My Orders.

## 9. Payment Module

### 9.1 Supported Payment Methods

Online prepaid: - UPI. - Debit cards. - Credit cards. - Net banking.

Cash on Delivery: - Available as a checkout option for any product. -
Requires the customer to contact Bhavna'z through WhatsApp. - Admin must
confirm the order after the WhatsApp conversation.

### 9.2 Payment Status

Support: - Pending. - Paid. - Failed.

Store: - Payment method. - Transaction/reference ID, when available. -
Payment amount. - Payment status. - Relevant transaction timestamps.

### 9.3 Payment Validation

-   Never mark an order as paid based only on a frontend success
    message.
-   Verify payment through the payment provider's trusted server-side
    confirmation mechanism.
-   Failed or abandoned payments must not reduce inventory.
-   Provide a retry option for eligible failed payments.
-   If a customer leaves the payment gateway, keep the order in Payment
    Pending.
-   Check the previous transaction before accepting a retry to prevent
    duplicate payments.

### 9.4 COD Workflow

1.  Customer selects COD.
2.  Website displays instructions to contact Bhavna'z on WhatsApp.
3.  Customer discusses and confirms the order.
4.  Admin confirms the order.
5.  Order moves to Processing.
6.  Inventory is reduced after confirmation.

For customized products, advance payment remains mandatory even when the
customer discusses the remaining payment through a COD arrangement.

## 10. Inventory Management

Inventory must be maintained at the individual variant level.

Requirements: - Admin can update stock quantities. - Stock must be
validated during checkout. - Stock must not become negative. - Stock
must decrease only after successful prepaid payment verification or
confirmed COD order. - Failed and abandoned payments must not reduce
stock. - Concurrent purchase attempts must not oversell available stock.

Inventory updates should be performed through reliable backend
transactions.

## 11. Order Management

### 11.1 Order Creation

Each order must receive a unique order ID.

Example:

`BHZ-2026-00125`

An order should store: - Customer ID. - Purchased product details. -
Variant and quantity. - Price at the time of purchase. - Discount. -
Delivery charges. - Total amount. - Delivery address snapshot. - Payment
method and status. - Order status. - Order creation timestamp.

Purchased product information should be preserved even if the original
product is later edited or removed.

### 11.2 Order Statuses

Support: - Order Placed. - Order Confirmed. - Processing / Being
Handcrafted. - Shipped. - Out for Delivery. - Delivered.

The customer should see only the current order status, not a detailed
progress timeline.

The admin can update order statuses.

### 11.3 Customer Order Details

My Orders should display: - Previous orders. - Order ID. - Products
purchased. - Selected size and colour. - Quantity. - Amount. - Payment
information. - Current order status.

Clicking a purchased product should open its normal Product Details
page.

There must be no separate Buy Again button.

Customers cannot cancel orders directly on the website. They must
contact Bhavna'z through WhatsApp, subject to the cancellation policy.

## 12. Custom Outfit Request Module

### 12.1 Request Form

Customers must log in before submitting a customization request.

The form should support: - Reference image uploads. - Body
measurements. - Design description. - Fabric preferences. - Colour
preferences. - Additional preferences.

### 12.2 Request Data

Each request should have: - Unique request ID. - Customer ID. -
Reference images. - Measurements. - Design description. - Preferences. -
Quoted price, when available. - Request status. - Creation and
modification timestamps.

### 12.3 Customization Workflow

1.  Customer submits a request.
2.  Request is stored in the database.
3.  Admin reviews the request.
4.  Admin communicates with the customer through WhatsApp.
5.  Admin determines feasibility and finalizes the quotation.
6.  Customer accepts the quotation through WhatsApp.
7.  Admin converts the accepted request into an order.
8.  Customer makes the required advance payment.
9.  Production begins according to agreed terms.

A customization request must not automatically become a confirmed order.

Customers can upload additional reference images until the design is
finalized.

Customers cannot cancel customization requests directly on the website.

### 12.4 Customer Request History

My Customization Requests should show: - Request details. - Uploaded
images. - Measurements. - Preferences. - Quotation. - Current request
status.

## 13. Promotional Offer Module

Promotions must be configurable through the admin dashboard.

Only one promotional offer can be active at a time.

The administrator should be able to: - Create an offer. - Edit discount
percentage. - Change offer heading and description. - Change banner
image. - Enable or disable an offer. - Remove an offer. - Set start and
end dates. - Configure eligibility. - Configure whether the offer
applies to regular products, customized outfits or both.

The initial offer is a 10% first-order discount.

Requirements: - No coupon code required. - Automatically applied at
checkout. - Available only once per eligible customer when configured as
a first-order offer. - Applies regardless of payment method, including
COD. - Must not be hardcoded. - Must be possible to replace it with a
different offer without modifying website code.

The backend must calculate and validate discounts. Frontend-calculated
discounts must not be trusted.

## 14. Homepage and Content Management

The admin dashboard must allow homepage content management.

### 14.1 Promotional Banner

Only one homepage promotional banner is displayed at a time.

Admin can: - Upload or replace the image. - Edit heading and
description. - Edit CTA text and destination. - Enable or disable the
banner. - Remove the banner.

### 14.2 Homepage Sections

Initial sections: - New Arrivals. - Trending. - Bestsellers. - Festive
Wear. - Custom Outfit section.

Admin can: - Add or remove products from sections. - Change section
order. - Enable or disable sections. - Update section content.

### 14.3 Other Website Content

Admin should be able to manage applicable content without code changes,
including: - About Us. - Contact Us. - FAQs. - Shipping policy. -
Cancellation and return policy. - Other relevant website content.

The official Instagram profile link should appear on the About Us page.

No Instagram photo gallery is required initially.

## 15. Review and Rating Module

Customers who have purchased a product can submit a review.

Features: - 1--5 star rating. - Written review. - Optional
customer-uploaded photos. - Verified-purchase validation. - Customers
can delete their own reviews. - Customers cannot edit an existing
review. - After deletion, a customer may submit a new review.

Reviews should appear on Product Details pages only.

The system must prevent unauthorized reviews and validate uploaded
media.

## 16. WhatsApp Integration and Notifications

WhatsApp is the primary communication channel for: - Product
enquiries. - Customization discussions. - COD confirmation. -
Order-related queries. - Cancellation and return requests.

A floating WhatsApp button should appear on: - Home. - Product
Details. - Custom Outfit Request.

Guests must be able to use the WhatsApp button.

### 16.1 Order Notifications

Order updates should be available through both WhatsApp and the website.

Important WhatsApp updates: - Order confirmation. - Order shipped. -
Order delivered.

The website should display the current order status under My Orders.

### 16.2 Notification Consent

-   Email/password and Google-login customers should see a WhatsApp
    consent checkbox at checkout.
-   Phone-number-and-OTP customers should have WhatsApp order updates
    enabled automatically using their verified phone number.

The no-WhatsApp scenario is outside the initial scope.

WhatsApp integration must follow the capabilities and messaging
requirements of the selected provider.

## 17. Return and Cancellation Management

### Regular Products

Returns or cancellations are considered only for genuine issues, such
as: - Fitting problems. - Torn or damaged products. - Other genuine
product issues.

Change-of-mind returns are not supported.

### Customized Products

Once production starts, cancellation or returns are not permitted except
for genuine issues, such as: - Incorrect measurements caused by
Bhavna'z. - Defective stitching. - Damaged products.

### Reporting

-   Issues must be reported within 3 days of delivery.
-   Customers contact Bhavna'z through WhatsApp.
-   Photo/video upload is not mandatory.
-   Refund discussions and handling happen through WhatsApp.
-   No refund tracking module is required initially.

## 18. Delivery Management

Delivery charges should be configurable.

Initial requirements: - Free delivery above an admin-defined order
value. - Delivery charges below that threshold. - No estimated delivery
date shown to customers. - No express delivery. - No weight-based or
location-based delivery pricing initially.

The free-delivery threshold must be editable through the admin
dashboard.

## 19. Admin Dashboard

The admin dashboard should provide comprehensive management
functionality.

### 19.1 Product Management

-   Create, edit and delete products.
-   Manage descriptions, prices and media.
-   Manage sizes and colours.
-   Manage size charts.
-   Manage product statuses.

### 19.2 Inventory Management

-   Manage variant-level stock.
-   View stock availability.
-   Update inventory.

### 19.3 Category and Collection Management

-   Create, edit and delete categories.
-   Create, edit and delete collections.
-   Manage product assignments.

### 19.4 Order Management

-   View orders.
-   View customer and payment information.
-   Update order status.
-   Confirm COD orders.
-   Manage order-related details.

### 19.5 Customer Management

-   View customer information.
-   View customer orders.
-   Manage customer-related records.

### 19.6 Customization Management

-   View requests.
-   Review uploaded images and measurements.
-   Add quotations.
-   Update request status.
-   Convert accepted requests into orders.

### 19.7 Promotions and Settings

-   Manage promotional offers.
-   Configure offer dates and eligibility.
-   Manage delivery threshold.
-   Manage homepage banner and sections.

### 19.8 Analytics

Analytics must be accessible only to administrators.

Include: - Total revenue. - Total orders. - Total customers. -
Bestselling products. - Monthly sales graph. - Pending orders. - Pending
customization requests. - Performance over time.

Analytics data must never be exposed through public customer APIs.

## 20. Suggested Database Entities

The following entities should be considered when designing the database:

  Entity               Purpose
  -------------------- -------------------------------------
  Users                Customer and administrator accounts
  Addresses            Saved customer delivery addresses
  Products             Main product information
  ProductVariants      Size and colour combinations
  Inventory            Variant-level stock quantities
  Categories           Product categories
  Collections          Curated product groups
  ProductMedia         Product images and videos
  SizeCharts           Product-specific size charts
  Cart                 Customer shopping cart
  CartItems            Products and variants in cart
  Orders               Order-level information
  OrderItems           Purchased product snapshots
  Payments             Payment transactions and status
  CustomRequests       Custom outfit requests
  CustomRequestMedia   Reference images
  Promotions           Promotional offer configuration
  Reviews              Product ratings and reviews
  ReviewMedia          Review photos
  Notifications        Order notification records
  SiteContent          Editable website content
  HomepageSections     Homepage section configuration
  HomepageBanner       Active promotional banner
  AdminSettings        Configurable website settings

The final database schema should be designed after selecting the
technology stack.

## 21. Security Requirements

The system must implement:

-   Secure authentication.
-   Password hashing.
-   Role-based authorization.
-   Server-side input validation.
-   Protection against SQL injection or equivalent database injection
    attacks.
-   Protection against cross-site scripting (XSS).
-   Protection against cross-site request forgery (CSRF), where
    applicable.
-   Secure file-upload validation.
-   Secure payment verification.
-   API access control.
-   Rate limiting for login and OTP endpoints.
-   Secure storage of sensitive credentials.
-   HTTPS for production traffic.

Customers must never be able to access another customer's orders,
addresses, customization requests or reviews through API manipulation.

Admin endpoints must be protected independently of frontend visibility.

## 22. File and Media Storage

The system must support: - Product images. - Optional product videos. -
Size-chart images or documents. - Customization reference images. -
Review photos. - Homepage banner images.

Requirements: - Validate file types and sizes. - Generate safe file
names. - Prevent unauthorized file access. - Store media separately from
core transactional records where appropriate. - Support replacing and
deleting media. - Avoid storing large media files directly in ordinary
database fields.

## 23. Non-Functional Requirements

### Performance

-   Homepage and product pages should load efficiently.
-   Product images should be optimized.
-   Large product catalogues should support pagination or equivalent
    loading strategies.
-   Database queries should be optimized.

### Reliability

-   Payment processing must handle failures safely.
-   Inventory updates must remain consistent.
-   Orders must not be duplicated due to repeated requests.
-   Important transactional operations should be atomic.

### Maintainability

-   Keep modules logically separated.
-   Avoid hardcoding editable business settings.
-   Use reusable components.
-   Maintain clear API and database documentation.

### Scalability

-   Architecture should allow future expansion.
-   Additional categories, products, customers and orders should be
    supported without major redesign.

## 24. Important Business Rules

1.  Login is mandatory for shopping actions and customization requests.
2.  Browsing is available to guests.
3.  Exact stock quantities are visible only to logged-in customers.
4.  Each size-colour combination has independent stock.
5.  Stock decreases only after verified prepaid payment or confirmed
    COD.
6.  COD requires WhatsApp discussion and admin confirmation.
7.  Customized products require advance payment.
8.  Customization requests do not automatically become orders.
9.  Only one promotional offer can be active at a time.
10. Promotions are editable and date-controlled.
11. First-order discounts are automatic and usable once per eligible
    customer.
12. First-order discounts apply regardless of payment method.
13. Customers cannot cancel orders directly on the website.
14. Customers cannot edit existing reviews.
15. Analytics are admin-only.
16. The website must not expose customer-specific information to other
    customers.

## 25. Acceptance Criteria

The initial version should be considered technically ready when:

-   Customers can register and log in using the supported methods.
-   Guests can browse the website without logging in.
-   Registered customers can add products to cart and place orders.
-   Product variants and their inventory are managed independently.
-   Out-of-stock variants cannot be purchased.
-   Online payments are verified securely.
-   COD orders require WhatsApp discussion and admin confirmation.
-   Custom outfit requests can be submitted and managed.
-   Accepted customization requests can be converted into orders.
-   First-order discounts work correctly and cannot be reused by the
    same eligible customer.
-   Admin can manage promotions, homepage content, products and
    inventory.
-   Order statuses appear correctly in My Orders.
-   Important WhatsApp order notifications are supported.
-   Reviews are restricted to verified purchasers.
-   Admin analytics are private.
-   Customer data and transactional information are protected.

------------------------------------------------------------------------

**End of TRD --- Version 1.0**

*Note: This document defines the technical requirements and
implementation behaviour. The selected technology stack, detailed API
contracts, database schema, payment provider and deployment architecture
should be finalized separately before development.*
